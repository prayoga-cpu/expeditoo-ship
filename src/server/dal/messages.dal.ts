import { db } from "@/db";
import { matchesConversationSearch } from "@/lib/conversation-search";
import {
  conversationBucket,
  type ConversationFilter,
} from "@/lib/conversation-filter";
import { listings } from "@/db/schema/listings";
import {
  conversations,
  conversationParticipants,
  messages,
  type InsertConversation,
  type InsertMessage,
} from "@/db/schema/messages";
import { eq, and, sql, inArray, gt, lt, asc, max, count, isNull, isNotNull, or } from "drizzle-orm";
import { nanoid } from "nanoid";

export const messagesDAL = {
  /**
   * Create a new conversation
   */
  async createConversation(
    data: InsertConversation,
    participantIds: string[]
  ) {
    return await db.transaction(async (tx) => {
      // 1. Create conversation
      const [newConv] = await tx
        .insert(conversations)
        .values(data)
        .returning();

      // 2. Add participants
      const participants = participantIds.map((userId) => ({
        id: nanoid(),
        conversationId: newConv.id,
        userId,
        joinedAt: new Date(),
      }));

      await tx.insert(conversationParticipants).values(participants);

      return newConv;
    });
  },

  /**
   * Find existing conversation between two users (optionally for a listing)
   */
  async findConversation(user1Id: string, user2Id: string, listingId?: string) {
    // This is a bit complex in SQL/Drizzle without raw queries, 
    // but we need to find a conversation where BOTH users are participants

    // 1. Get conversation IDs for user1
    const user1Convs = await db
      .select({ id: conversationParticipants.conversationId })
      .from(conversationParticipants)
      .where(eq(conversationParticipants.userId, user1Id));

    const user1ConvIds = user1Convs.map(c => c.id);

    if (user1ConvIds.length === 0) return null;

    // 2. Check if user2 is in any of those conversations
    const commonConvs = await db
      .select({
        id: conversationParticipants.conversationId,
        listingId: conversations.listingId
      })
      .from(conversationParticipants)
      .innerJoin(conversations, eq(conversationParticipants.conversationId, conversations.id))
      .where(and(
        eq(conversationParticipants.userId, user2Id),
        inArray(conversationParticipants.conversationId, user1ConvIds),
        listingId ? eq(conversations.listingId, listingId) : undefined
      ))
      .limit(1);

    return commonConvs[0] || null;
  },

  /**
   * Create a message
   */
  async createMessage(data: InsertMessage) {
    return await db.transaction(async (tx) => {
      // 1. Insert message
      const [newMessage] = await tx.insert(messages).values(data).returning();

      // 2. Update conversation lastMessageAt
      await tx
        .update(conversations)
        .set({
          lastMessageAt: new Date(),
          updatedAt: new Date()
        })
        .where(eq(conversations.id, data.conversationId));

      // 3. Reset deletedAt for all participants (un-delete conversation when new message arrives)
      await tx
        .update(conversationParticipants)
        .set({ deletedAt: null })
        .where(eq(conversationParticipants.conversationId, data.conversationId));

      return newMessage;
    });
  },

  /**
   * Get user conversations with last message and other participant
   * @param userId - Current user ID
   * @param limit - Number of conversations to return
   * @param offset - Offset for pagination
   * @param search - Optional search query (filters by participant name or pseudo, or listing title)
   * @param filter - Optional state of the job (conversation-filter.ts); `all` filters nothing
   */
  async getUserConversations(
    userId: string,
    limit: number,
    offset: number,
    search?: string,
    filter: ConversationFilter = "all"
  ) {
    // Get conversations where user is a participant AND has not soft-deleted
    const userConvs = await db.query.conversationParticipants.findMany({
      where: and(
        eq(conversationParticipants.userId, userId),
        // Filter out soft-deleted conversations (deletedAt is null means not deleted)
        sql`${conversationParticipants.deletedAt} IS NULL`
      ),
      with: {
        conversation: {
          with: {
            participants: {
              with: {
                user: {
                  columns: {
                    id: true,
                    name: true,
                    // For the avatar's two initials, nothing else (#32).
                    firstName: true,
                    lastName: true,
                    // The pseudo the inbox shows instead of the name when
                    // there is one (client feedback 2026-11-19, #32). Nothing
                    // else of `user` belongs in a message payload.
                    alias: true,
                    // Set once the account is deleted: the thread says so and closes.
                    deletedAt: true,
                    image: true,
                  },
                },
              },
            },
            listing: {
              columns: {
                id: true,
                title: true,
                reference: true,
                status: true,
                // Searched, and shown as the thread's route (§D5).
                pickupCity: true,
                dropoffCity: true,
                // The row's « 20 nov. – 22 nov. ». Towns and dates only: no
                // street, postal code or pin belongs in an inbox payload
                // (listing_privacy_spec.md).
                pickupFrom: true,
                pickupUntil: true,
                dropoffFrom: true,
                dropoffUntil: true,
              },
              with: {
                photos: {
                  limit: 1,
                  orderBy: (photos, { asc }) => [asc(photos.order)],
                },
              },
            },
            messages: {
              columns: {
                content: true,
                createdAt: true,
              },
              orderBy: (messages, { desc }) => [desc(messages.createdAt)],
              limit: 1,
            },
          },
        },
      },
      orderBy: (cp, { desc }) => [desc(cp.lastReadAt)], // Ideally order by conversation.lastMessageAt
    });

    // Map and sort by lastMessageAt
    let conversations = userConvs
      .map((uc) => uc.conversation)
      .sort((a, b) => {
        const dateA = a.lastMessageAt
          ? new Date(a.lastMessageAt).getTime()
          : 0;
        const dateB = b.lastMessageAt
          ? new Date(b.lastMessageAt).getTime()
          : 0;
        return dateB - dateA;
      });

    // Apply search filter if provided: the other person's name or pseudo, the job's
    // title, either of its towns, a typed route or its reference
    // (conversation-search.ts, client_feedback_2026_10_21_spec.md §D5).
    if (search) {
      conversations = conversations.filter((conv) =>
        matchesConversationSearch(
          {
            participantNames: conv.participants
              .filter((p) => p.user.id !== userId)
              // The pseudo is what the row shows, so it is what people
              // type — with or without its « @ ».
              .flatMap((p) => [
                p.user.name,
                p.user.alias ? `@${p.user.alias}` : null,
              ]),
            listing: conv.listing,
          },
          search
        )
      );
    }

    // The state of the job, on the same rows and before the page is cut, so
    // it combines with the search and a page is never short of matches that
    // exist (client feedback 2026-11-19, #26).
    if (filter !== "all") {
      conversations = conversations.filter(
        (conv) => conversationBucket(conv.listing?.status) === filter
      );
    }

    // Apply pagination after filtering
    return conversations.slice(offset, offset + limit);
  },

  /**
   * How many of the caller's conversations sit on a job in each status — one
   * grouped read, `status: null` being the conversations about no job.
   *
   * The same two rules as the list above and no others: the caller is a
   * participant, and has not deleted the conversation (a new message clears
   * `deleted_at`, so a revived thread counts again). The service folds the
   * statuses into the chips' buckets; this stays a plain count per status so
   * the mapping has one home.
   */
  async countUserConversationsByListingStatus(userId: string) {
    return await db
      .select({ status: listings.status, count: count() })
      .from(conversationParticipants)
      .innerJoin(
        conversations,
        eq(conversations.id, conversationParticipants.conversationId)
      )
      .leftJoin(listings, eq(listings.id, conversations.listingId))
      .where(
        and(
          eq(conversationParticipants.userId, userId),
          isNull(conversationParticipants.deletedAt)
        )
      )
      .groupBy(listings.status);
  },

  /**
   * Get messages for a conversation
   * Optionally filters by lastClearedAt if provided
   */
  async getMessages(conversationId: string, limit: number, offset: number, lastClearedAt?: Date | null) {
    return await db.query.messages.findMany({
      where: and(
        eq(messages.conversationId, conversationId),
        lastClearedAt ? gt(messages.createdAt, lastClearedAt) : undefined
      ),
      orderBy: (msgs, { desc }) => [desc(msgs.createdAt)],
      limit,
      offset,
      with: {
        sender: {
          columns: {
            id: true,
            name: true,
            firstName: true,
            lastName: true,
            alias: true,
            // Set once the account is deleted: the thread says so and closes.
            deletedAt: true,
            image: true,
          }
        },
        // The offer this message carries, if any. Price, dates and status are
        // read here rather than copied onto the message, so a withdrawn or
        // awarded offer renders its current state with no message rewrite.
        threadOffer: {
          with: {
            // `slots` so the card can tell a one-slot bid (accepted in the bubble)
            // from a several-slot one (a slot is chosen on the job page).
            offer: {
              // `priceCents` is the bid's price *now*: a counter the carrier
              // accepted or a revised bid moves it, and the card's own price
              // is frozen at the moment it was sent (2.101.0, B3).
              // The counter-price fields let the carrier answer a client's
              // price in the thread, where its notification is read (T10);
              // both sides already see them on the job page.
              columns: {
                id: true,
                listingId: true,
                status: true,
                priceCents: true,
                proposedAt: true,
                counterPriceCents: true,
                counterNote: true,
              },
              with: { slots: { columns: { id: true } } },
            },
            vehicle: {
              columns: { id: true, type: true, make: true, model: true },
            },
          },
        },
      }
    });
  },

  /**
   * Get conversation details
   */
  async getConversationById(conversationId: string) {
    return await db.query.conversations.findFirst({
      where: eq(conversations.id, conversationId),
      with: {
        participants: {
          with: {
            user: {
              columns: {
                id: true,
                name: true,
                firstName: true,
                lastName: true,
                alias: true,
                // Set once the account is deleted: the thread says so and closes.
                deletedAt: true,
                image: true,
              }
            }
          }
        },
        // Narrowed deliberately. This was a bare relation, so the entire
        // listings row - budgetCents, shipperId, addresses, origin,
        // externalRef - shipped to every thread participant. The offer context
        // now depends on this row, so it is narrowed rather than built on.
        listing: {
          columns: {
            id: true,
            title: true,
            reference: true,
            status: true,
            origin: true,
            shipperId: true,
            budgetCents: true,
            isFixedPrice: true,
            expiresAt: true,
            isFlexible: true,
            pickupWindows: true,
            weightKg: true,
            lengthCm: true,
            widthCm: true,
            heightCm: true,
            pickupFrom: true,
            pickupUntil: true,
            // The thread header's route and dates - town level, like the inbox.
            pickupCity: true,
            dropoffCity: true,
            dropoffFrom: true,
            dropoffUntil: true,
          },
          with: {
            photos: {
              limit: 1,
            }
          }
        }
      }
    });
  },

  /**
   * When this sender last wrote in this conversation before `before`, or
   * null — what keeps a burst of messages from becoming a burst of SMS
   * (client_feedback_2026_10_29_spec.md §N7).
   */
  async lastMessageAtBefore(
    conversationId: string,
    senderId: string,
    before: Date
  ): Promise<Date | null> {
    const [row] = await db
      // `max()` of the column, not a raw `sql` template: the raw value is the
      // string « 2026-11-14 22:27:57 » with no zone, which `new Date()` reads
      // in the *server's* zone — an 8-hour error on a UTC+8 host, which made
      // every message look hours old and defeated the quiet window. The column's
      // own decoder reads it as the UTC it is.
      .select({ at: max(messages.createdAt) })
      .from(messages)
      .where(
        and(
          eq(messages.conversationId, conversationId),
          eq(messages.senderId, senderId),
          lt(messages.createdAt, before)
        )
      );
    return row?.at ?? null;
  },

  /**
   * Mark conversation as read for a user
   */
  async markAsRead(conversationId: string, userId: string) {
    // Update participant's lastReadAt
    await db
      .update(conversationParticipants)
      .set({ lastReadAt: new Date() })
      .where(and(
        eq(conversationParticipants.conversationId, conversationId),
        eq(conversationParticipants.userId, userId)
      ));

    // Also mark messages as read (optional, but good for stats)
    // In a real app, we might only mark messages sent by others
    await db
      .update(messages)
      .set({ isRead: true })
      .where(and(
        eq(messages.conversationId, conversationId),
        sql`${messages.senderId} != ${userId}`
      ));
  },

  /**
   * Get unread count for user
   * Excludes soft-deleted conversations
   */
  async getUnreadCount(userId: string) {
    // Count conversations where lastMessageAt > lastReadAt
    // Excludes conversations that the user has soft-deleted
    // AND ensures there is at least one message in the conversation (lastMessageAt is not null)

    const result = await db.execute(sql`
      SELECT COUNT(DISTINCT c.id) as count
      FROM conversations c
      JOIN conversation_participants cp ON c.id = cp.conversation_id
      WHERE cp.user_id = ${userId}
      AND cp.deleted_at IS NULL
      AND c.last_message_at IS NOT NULL
      AND (cp.last_read_at IS NULL OR c.last_message_at > cp.last_read_at)
    `);

    return Number(result[0]?.count || 0);
  },

  /**
   * Unread conversations per request, for the requester's « Mes demandes »
   * (U10). The same rule as `getUnreadCount` — a conversation this user has
   * not deleted, with a message after their last read — counted per
   * `listing_id`. Requests with nothing unread are absent from the map.
   */
  async countUnreadByListing(userId: string, listingIds: string[]) {
    if (listingIds.length === 0) return new Map<string, number>();
    const rows = await db
      .select({
        listingId: conversations.listingId,
        unread: sql<number>`count(distinct ${conversations.id})::int`,
      })
      .from(conversations)
      .innerJoin(
        conversationParticipants,
        eq(conversationParticipants.conversationId, conversations.id)
      )
      .where(
        and(
          eq(conversationParticipants.userId, userId),
          isNull(conversationParticipants.deletedAt),
          isNotNull(conversations.lastMessageAt),
          inArray(conversations.listingId, listingIds),
          or(
            isNull(conversationParticipants.lastReadAt),
            gt(conversations.lastMessageAt, conversationParticipants.lastReadAt)
          )
        )
      )
      .groupBy(conversations.listingId);

    const byListing = new Map<string, number>();
    for (const row of rows) {
      if (row.listingId) byListing.set(row.listingId, Number(row.unread));
    }
    return byListing;
  },

  /**
   * Mark all conversations as seen for a user
   * Updates lastReadAt to current time for all non-deleted participant entries
   * Returns 0 if user has no active conversations (graceful handling)
   */
  async markAllAsSeen(userId: string) {
    try {
      const result = await db
        .update(conversationParticipants)
        .set({ lastReadAt: new Date() })
        .where(
          and(
            eq(conversationParticipants.userId, userId),
            sql`${conversationParticipants.deletedAt} IS NULL`
          )
        )
        .returning({ id: conversationParticipants.id });

      return result.length;
    } catch (error) {
      // Log error but return 0 gracefully - this is a non-critical operation
      console.error('[markAllAsSeen] Database error:', error);
      return 0;
    }
  },

  /**
   * Add a participant to a conversation
   */
  async addParticipant(conversationId: string, userId: string) {
    const existing = await db
      .select()
      .from(conversationParticipants)
      .where(and(
        eq(conversationParticipants.conversationId, conversationId),
        eq(conversationParticipants.userId, userId)
      ))
      .limit(1);

    if (existing.length > 0) return existing[0];

    const [participant] = await db
      .insert(conversationParticipants)
      .values({
        id: nanoid(),
        conversationId,
        userId,
        joinedAt: new Date(),
      })
      .returning();

    return participant;
  },

  /**
   * Soft delete conversation for a user (Telegram-like behavior)
   * - Sets deletedAt to hide conversation from inbox
   * - Sets lastClearedAt so old messages are hidden when conversation reappears
   * - The other participant can still see the conversation
   * - When a new message arrives, deletedAt is reset but lastClearedAt remains
   * @param conversationId - Conversation to delete
   * @param userId - User performing the delete
   */
  async softDeleteConversation(conversationId: string, userId: string) {
    const now = new Date();

    const result = await db
      .update(conversationParticipants)
      .set({
        deletedAt: now,
        lastClearedAt: now, // Clear history up to this point
      })
      .where(
        and(
          eq(conversationParticipants.conversationId, conversationId),
          eq(conversationParticipants.userId, userId)
        )
      )
      .returning({ id: conversationParticipants.id });

    return result.length > 0;
  },

  /**
   * The caller's own support thread, if they already have one.
   *
   * Joins on `conversations.type` rather than reading the type off whichever
   * participant row comes back first. That shortcut is what made the web
   * client open a *second* support conversation for anyone who had ever
   * messaged a carrier — their first participant row is a LISTING chat, the
   * type check fails, and a fresh thread is created on every visit. The admin
   * inbox then shows one person as several unrelated conversations.
   *
   * Oldest wins, so where duplicates already exist both products converge on
   * the thread that holds the history.
   */
  async findSupportConversation(userId: string) {
    const [existing] = await db
      .select({ id: conversations.id })
      .from(conversations)
      .innerJoin(
        conversationParticipants,
        eq(conversationParticipants.conversationId, conversations.id)
      )
      .where(
        and(
          eq(conversations.type, "SUPPORT"),
          eq(conversationParticipants.userId, userId)
        )
      )
      .orderBy(asc(conversations.createdAt))
      .limit(1);

    return existing ?? null;
  },
};
