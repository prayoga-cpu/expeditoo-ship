import { accountClosureDal } from "@/server/dal/account-closure.dal";
import { messagesDAL } from "@/server/dal/messages.dal";
import { reviewsService } from "./reviews.service";
import * as userService from "./user.service";
import {
  type SendMessageInput,
  type GetMessagesQuery,
  type GetConversationsQuery,
} from "@/server/dto/messages.dto";
import {
  toConversationCounts,
  type ConversationFilter,
} from "@/lib/conversation-filter";
import { nanoid } from "nanoid";
import { publishNewMessage } from "./message-publish";
import { threadOffersService } from "./thread-offers.service";
import { driverAlertsService } from "./driver-alerts.service";
import { requesterAlertsService } from "./requester-alerts.service";

export class MessageError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = "MessageError";
  }
}

async function isSupportStaff(userId: string): Promise<boolean> {
  return (
    (await userService.hasRole(userId, "admin")) ||
    (await userService.hasRole(userId, "support"))
  );
}

export const messagesService = {
  /**
   * Send a message (and create conversation if needed)
   * Publishes real-time events via Ably after successful DB operation
   * @param senderId - Sender user ID
   * @param input - Message input
   * @param senderInfo - Sender info from session (avoids DB query)
   */
  async sendMessage(
    senderId: string,
    input: SendMessageInput,
    senderInfo?: { name: string; image: string | null }
  ) {
    let conversationId = input.conversationId;
    let recipientId: string | null = null;

    // If no conversation ID, try to find or create one
    if (!conversationId) {
      if (!input.recipientId) {
        throw new Error("Recipient ID is required to start a new conversation");
      }
      recipientId = input.recipientId;

      // Check if conversation exists
      const existingConv = await messagesDAL.findConversation(
        senderId,
        input.recipientId,
        input.listingId
      );

      if (existingConv) {
        conversationId = existingConv.id;
      } else {
        // Create new conversation
        const newConv = await messagesDAL.createConversation(
          {
            id: nanoid(),
            listingId: input.listingId,
          },
          [senderId, input.recipientId]
        );
        conversationId = newConv.id;
      }
    } else {
      // Posting into a thread needs a seat in it. Holding the id is not a seat:
      // ids travel in links, notifications and the realtime channel names.
      const conv = await messagesDAL.getConversationById(conversationId);
      if (!conv) {
        throw new MessageError("CONVERSATION_NOT_FOUND", "Conversation not found", 404);
      }
      const otherParticipant = conv.participants.find((p) => p.user.id !== senderId);
      recipientId = otherParticipant?.user.id || null;

      const isParticipant = conv.participants.some((p) => p.user.id === senderId);
      if (!isParticipant) {
        // Staff may answer a SUPPORT thread and are seated in it; nobody else
        // may write into a thread they are not part of.
        if (conv.type !== "SUPPORT" || !(await isSupportStaff(senderId))) {
          throw new MessageError(
            "FORBIDDEN",
            "Not authorized to post in this conversation",
            403
          );
        }
        await messagesDAL.addParticipant(conversationId, senderId);
      }
    }

    // Nobody reads a deleted account's inbox (account_deletion_spec.md §5).
    if (recipientId && (await accountClosureDal.get(recipientId))?.deletedAt) {
      throw new MessageError(
        "RECIPIENT_ACCOUNT_DELETED",
        "This account has been deleted",
        409
      );
    }

    // Create the message
    const message = await messagesDAL.createMessage({
      id: nanoid(),
      conversationId: conversationId!,
      senderId,
      content: input.content,
    });

    publishNewMessage({
      conversationId: conversationId!,
      senderId,
      recipientId,
      message,
      content: input.content,
      senderInfo,
    });

    // An email and a text to the driver when their client writes (§N7 of the
    // 29 October spec). Not awaited: the message is sent whatever they do.
    void driverAlertsService
      .onNewMessage({
        conversationId: conversationId!,
        senderId,
        recipientId,
        sentAt: message.createdAt ? new Date(message.createdAt) : new Date(),
      })
      .catch((e) => console.error("driver message alert failed", e));

    // And the other way round: the requester hears when a driver writes to
    // them (requester_message_alert_spec.md). Each service answers only its own
    // direction, so calling both is how a message reaches the right one.
    void requesterAlertsService
      .onDriverMessage({
        conversationId: conversationId!,
        senderId,
        recipientId,
        sentAt: message.createdAt ? new Date(message.createdAt) : new Date(),
      })
      .catch((e) => console.error("requester message alert failed", e));

    return {
      message,
      conversationId,
    };
  },

  /**
   * The caller's support thread, created on first use.
   *
   * Both entry points route through here — the web client's
   * `/api/chat/support` and the Expedion bridge's `/api/expedion/support` — so
   * a person who writes in from the Flutter app and again from the website
   * lands in one thread, which is the thread the admin inbox shows.
   *
   * Two simultaneous first-time calls can still race into two threads; there
   * is no unique constraint to lean on, and one duplicate on a first message
   * is cheaper than serialising every support request. `findSupportConversation`
   * takes the oldest, so the pair collapses back to one from then on.
   */
  async getOrCreateSupportConversation(userId: string) {
    const existing = await messagesDAL.findSupportConversation(userId);
    if (existing) return { conversationId: existing.id, created: false };

    const conversation = await messagesDAL.createConversation(
      { id: nanoid(), type: "SUPPORT", listingId: null },
      [userId]
    );

    return { conversationId: conversation.id, created: true };
  },

  /**
   * Get user's inbox
   */
  async getInbox(userId: string, query: InboxQuery) {
    const offset = (query.page - 1) * query.limit;
    const conversations = await messagesDAL.getUserConversations(
      userId,
      query.limit,
      offset,
      query.search, // Pass search query to DAL
      query.filter ?? "all"
    );

    // Transform for UI
    const items = conversations.map((conv) => {
      // Find the other participant
      const otherParticipant = conv.participants.find(
        (p) => p.user.id !== userId
      )?.user;

      // Check if unread
      const myParticipant = conv.participants.find((p) => p.user.id === userId);
      const isUnread =
        conv.lastMessageAt &&
        (!myParticipant?.lastReadAt ||
          new Date(conv.lastMessageAt) > new Date(myParticipant.lastReadAt));

      return {
        id: conv.id,
        otherParticipant,
        // SUPPORT or LISTING, so the row can say which.
        type: conv.type,
        listing: toInboxListing(conv.listing),
        lastMessageAt: conv.lastMessageAt,
        isUnread,
        lastMessage: conv.messages[0]?.content || null,
      };
    });

    return {
      items,
      page: query.page,
      limit: query.limit,
      // Total count would require another query, skipping for now
    };
  },

  /**
   * How many of the caller's conversations each filter chip holds
   * (client feedback 2026-11-19, #26).
   *
   * The caller's own, always: `userId` is the session's, and the read behind
   * it has no other way in. Totals, not search results — the numbers describe
   * the inbox, and do not move while someone types in the search box.
   */
  async getInboxCounts(userId: string) {
    const rows = await messagesDAL.countUserConversationsByListingStatus(userId);
    return toConversationCounts(rows);
  },

  /**
   * Get messages for a conversation
   */
  async getThread(
    userId: string,
    conversationId: string,
    query: GetMessagesQuery,
    { markRead = true }: { markRead?: boolean } = {}
  ) {
    // Verify participation
    const conversation = await messagesDAL.getConversationById(conversationId);
    if (!conversation) {
      throw new Error("Conversation not found");
    }

    const isParticipant = conversation.participants.some(
      (p) => p.user.id === userId
    );

    // Allow Admin to participate in Support chats
    if (!isParticipant) {
      const isSupport = conversation.type === 'SUPPORT';
      if (isSupport) {
        const isStaff =
          (await userService.hasRole(userId, 'admin')) ||
          (await userService.hasRole(userId, 'support'));
        if (!isStaff) {
          throw new Error("Not authorized to view this conversation");
        }
        // Admin is allowed, proceed (optional: could auto-add participant here too)
      } else {
        throw new Error("Not authorized to view this conversation");
      }
    }

    // Find current user participant data to check for lastClearedAt
    const currentParticipant = conversation.participants.find(
      (p) => p.user.id === userId
    );

    // Find the other participant for read receipt calculation
    const otherParticipant = conversation.participants.find(
      (p) => p.user.id !== userId
    );

    const offset = (query.page - 1) * query.limit;
    const rawMessages = await messagesDAL.getMessages(
      conversationId,
      query.limit,
      offset,
      currentParticipant?.lastClearedAt // Pass lastClearedAt to filter messages
    );

    // Mark as read when fetching first page.
    //
    // Suppressed for an admin viewing the account: this write is visible to
    // the *other* party as a read receipt, so it would tell them their message
    // had been read by someone who never read it, and it cannot be undone.
    if (query.page === 1 && markRead) {
      await messagesDAL.markAsRead(conversationId, userId);
    }

    // Transform messages with read receipt info
    const messages = rawMessages.reverse().map((msg) => ({
      ...msg,
      isOwn: msg.senderId === userId,
      // Read receipt: a message is "seen" if the other user has read it
      // (their lastReadAt is after the message createdAt)
      readByOther:
        msg.senderId === userId &&
        otherParticipant?.lastReadAt &&
        new Date(otherParticipant.lastReadAt) >= new Date(msg.createdAt),
    }));

    // Get stats for other participant (with graceful error handling)
    let otherParticipantData = null;
    if (otherParticipant) {
      try {
        const stats = await reviewsService.getUserStats(otherParticipant.user.id);
        otherParticipantData = {
          ...otherParticipant.user,
          rating: stats.average,
          reviewsCount: stats.total,
        };
      } catch (error) {
        // If reviews query fails, still return user data without stats
        console.error("[messages.service] Failed to get user stats:", error);
        otherParticipantData = {
          ...otherParticipant.user,
          rating: 0,
          reviewsCount: 0,
        };
      }
    }

    return {
      conversation,
      otherParticipant: otherParticipantData, // Add this for frontend
      messages,
      // Whether this viewer may put a price on the table here, decided once on
      // the server so no client re-derives a permission and all three shells
      // agree. See docs/specs/thread_offer_spec.md §7.
      //
      // Contained, and loudly: the offer button is an addition to a surface
      // people depend on, so a gate that cannot answer costs them the button
      // and not the conversation. Without this, an unapplied migration takes
      // every thread in the app down with it.
      offerContext: await offerContextOrNull(userId, conversation),
      page: query.page,
      limit: query.limit,
    };
  },

  /**
   * Get unread count
   */
  async getUnreadCount(userId: string) {
    return await messagesDAL.getUnreadCount(userId);
  },

  /**
   * Mark all conversations as seen (update lastReadAt for all)
   * Called when user visits the messages page
   */
  async markAllAsSeen(userId: string) {
    return await messagesDAL.markAllAsSeen(userId);
  },

  /**
   * Soft delete conversation for a user (Telegram-like behavior)
   * @param userId - User performing the delete
   * @param conversationId - Conversation to delete
   */
  async deleteConversation(userId: string, conversationId: string) {
    // Verify user is a participant
    const conversation = await messagesDAL.getConversationById(conversationId);
    if (!conversation) {
      throw new Error("Conversation not found");
    }

    const isParticipant = conversation.participants.some(
      (p) => p.user.id === userId
    );
    if (!isParticipant) {
      throw new Error("Not authorized to delete this conversation");
    }

    return await messagesDAL.softDeleteConversation(conversationId, userId);
  },
};

/** `filter` is optional here: absent means every conversation. */
type InboxQuery = Omit<GetConversationsQuery, "filter"> & {
  filter?: ConversationFilter;
};

type InboxListing = NonNullable<
  Awaited<ReturnType<typeof messagesDAL.getUserConversations>>[number]["listing"]
>;

const iso = (value: Date | string) => new Date(value).toISOString();

/**
 * What an inbox row may say about its job: the title, the reference, the two
 * towns and the dates. Named field by field, so a column added to the DAL
 * read does not reach every participant by default (listing_privacy_spec.md).
 */
function toInboxListing(listing: InboxListing | null) {
  if (!listing) return null;
  return {
    id: listing.id,
    title: listing.title,
    reference: listing.reference,
    status: listing.status,
    pickupCity: listing.pickupCity,
    dropoffCity: listing.dropoffCity,
    pickupFrom: iso(listing.pickupFrom),
    pickupUntil: iso(listing.pickupUntil),
    dropoffFrom: iso(listing.dropoffFrom),
    dropoffUntil: iso(listing.dropoffUntil),
    photos: (listing.photos ?? []).map((photo) => ({ url: photo.url })),
  };
}

/**
 * The offer gate, or nothing.
 *
 * Never throws: a thread must render even when the thread-offer table is
 * missing or its query fails. The error is logged rather than swallowed, so a
 * broken gate is visible in the server log instead of only in the absence of a
 * button. See docs/specs/thread_offer_spec.md §7.
 */
async function offerContextOrNull(
  userId: string,
  conversation: Parameters<typeof threadOffersService.contextFor>[1]
) {
  try {
    return await threadOffersService.contextFor(userId, conversation);
  } catch (error) {
    console.error("[messages.service] offer context failed:", error);
    return null;
  }
}
