import { describe, it, expect, vi, beforeEach } from 'vitest';
import { requesterAlertsService } from '@/server/services/requester-alerts.service';
import { messagesService } from '../messages.service';
import { messagesDAL } from '@/server/dal/messages.dal';
import * as userService from '@/server/services/user.service';
import { reviewsService } from '@/server/services/reviews.service';
import { ablyServer } from '@/lib/ably-server';

vi.mock('@/lib/ably-server', () => {
  const ablyServerMock = {
    publishMessage: vi.fn(),
    publishMessageBadge: vi.fn(),
    publishNotification: vi.fn(),
  };
  return {
    ablyServer: ablyServerMock,
    default: { ablyServer: ablyServerMock }
  };
});

vi.mock('@/server/dal/messages.dal', () => ({
  messagesDAL: {
    findConversation: vi.fn(),
    findSupportConversation: vi.fn(),
    createConversation: vi.fn(),
    getConversationById: vi.fn(),
    createMessage: vi.fn(),
    getUnreadCount: vi.fn(),
    getUserConversations: vi.fn(),
    countUserConversationsByListingStatus: vi.fn(),
    getMessages: vi.fn(),
    markAsRead: vi.fn(),
    markAllAsSeen: vi.fn(),
    softDeleteConversation: vi.fn(),
    addParticipant: vi.fn(),
  }
}));

vi.mock('@/server/services/user.service', () => ({
  hasRole: vi.fn(),
}));

// getThread computes the offer gate. Its own behaviour has a dedicated suite;
// stubbed here so this file stays a unit test of the messaging service and
// does not reach the database through the thread-offer DAL.
vi.mock('@/server/services/thread-offers.service', () => ({
  threadOffersService: {
    contextFor: vi.fn().mockResolvedValue({
      lane: 'standalone',
      canOffer: true,
      blockedBy: null,
      job: null,
      viewerCanAward: false,
    }),
  },
  ThreadOfferError: class extends Error {},
}));

vi.mock('@/server/services/reviews.service', () => ({
  reviewsService: {
    getUserStats: vi.fn(),
  }
}));

vi.mock('@/server/services/requester-alerts.service', () => ({
  requesterAlertsService: { onDriverMessage: vi.fn().mockResolvedValue({ email: false }) },
}));
vi.mock('@/server/services/driver-alerts.service', () => ({
  driverAlertsService: { onNewMessage: vi.fn().mockResolvedValue({ sms: false, email: false }) },
}));

const closure = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('@/server/dal/account-closure.dal', () => ({ accountClosureDal: closure }));

vi.mock('nanoid', () => ({
  nanoid: () => 'nano-id',
}));

describe('messagesService', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should have ablyServer mocked', () => {
        expect(ablyServer).toBeDefined();
        expect(ablyServer.publishMessage).toBeDefined();
    });

    describe('sendMessage', () => {
        it('should create new conversation if not exists', async () => {
            vi.mocked(messagesDAL.findConversation).mockResolvedValue(null);
            vi.mocked(messagesDAL.createConversation).mockResolvedValue({ id: 'conv-1' } as any);
            vi.mocked(messagesDAL.createMessage).mockResolvedValue({ id: 'msg-1', createdAt: new Date() } as any);

            const result = await messagesService.sendMessage('user-1', {
                recipientId: 'user-2',
                content: 'Hello',
                conversationId: undefined
            });

            expect(messagesDAL.createConversation).toHaveBeenCalled();
            expect(result.conversationId).toBe('conv-1');
            // expect(ablyServer.publishMessage).toHaveBeenCalled(); // Disabled in service for now
        });

        it('offers the message to the requester alert, which decides whether it is theirs', async () => {
            vi.mocked(messagesDAL.findConversation).mockResolvedValue({ id: 'conv-exist' } as any);
            vi.mocked(messagesDAL.createMessage).mockResolvedValue({ id: 'msg-1', createdAt: new Date() } as any);

            await messagesService.sendMessage('driver-1', {
                recipientId: 'requester-1',
                content: 'Hello',
                conversationId: undefined
            });

            expect(requesterAlertsService.onDriverMessage).toHaveBeenCalledWith(
                expect.objectContaining({ conversationId: 'conv-exist', senderId: 'driver-1', recipientId: 'requester-1' })
            );
        });

        it('should use existing conversation', async () => {
             vi.mocked(messagesDAL.findConversation).mockResolvedValue({ id: 'conv-exist' } as any);
             vi.mocked(messagesDAL.createMessage).mockResolvedValue({ id: 'msg-1', createdAt: new Date() } as any);

             const result = await messagesService.sendMessage('user-1', {
                 recipientId: 'user-2',
                 content: 'Hello',
                 conversationId: undefined
             });

             expect(messagesDAL.createConversation).not.toHaveBeenCalled();
             expect(result.conversationId).toBe('conv-exist');
        });

        it('refuses to write to a deleted account, and stores nothing', async () => {
             vi.mocked(messagesDAL.findConversation).mockResolvedValue({ id: 'conv-exist' } as any);
             closure.get.mockResolvedValueOnce({ id: 'user-2', deletedAt: new Date() });

             await expect(
                 messagesService.sendMessage('user-1', { recipientId: 'user-2', content: 'Hello', conversationId: undefined })
             ).rejects.toMatchObject({ code: 'RECIPIENT_ACCOUNT_DELETED', status: 409 });
             expect(messagesDAL.createMessage).not.toHaveBeenCalled();
        });

        it('should allow admin to join support chat', async () => {
             vi.mocked(messagesDAL.getConversationById).mockResolvedValue({
                 id: 'support-chat',
                 type: 'SUPPORT',
                 participants: [{ user: { id: 'user-other' } }]
             } as any);
             vi.mocked(userService.hasRole).mockResolvedValue(true);
             vi.mocked(messagesDAL.createMessage).mockResolvedValue({ id: 'msg-1', createdAt: new Date() } as any);

             await messagesService.sendMessage('admin-user', {
                 conversationId: 'support-chat',
                 content: 'Helping out'
             });

             expect(messagesDAL.addParticipant).toHaveBeenCalledWith('support-chat', 'admin-user');
        });
    });

    describe('sendMessage into a conversation id', () => {
        const thread = (type: string, ids: string[]) => ({
            id: 'conv-x',
            type,
            participants: ids.map((id) => ({ user: { id } })),
        }) as any;

        it('answers 404 for an unknown id and writes nothing', async () => {
            vi.mocked(messagesDAL.getConversationById).mockResolvedValue(null as never);
            await expect(
                messagesService.sendMessage('user-1', { conversationId: 'nope', content: 'Hi' })
            ).rejects.toMatchObject({ code: 'CONVERSATION_NOT_FOUND', status: 404 });
            expect(messagesDAL.createMessage).not.toHaveBeenCalled();
        });

        it('refuses a signed-in user who is not in the thread (403)', async () => {
            vi.mocked(messagesDAL.getConversationById).mockResolvedValue(thread('DIRECT', ['a', 'b']));
            await expect(
                messagesService.sendMessage('intruder', { conversationId: 'conv-x', content: 'Hi' })
            ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
            expect(messagesDAL.createMessage).not.toHaveBeenCalled();
            expect(messagesDAL.addParticipant).not.toHaveBeenCalled();
        });

        it('refuses a non-staff user on a SUPPORT thread they are not in', async () => {
            vi.mocked(messagesDAL.getConversationById).mockResolvedValue(thread('SUPPORT', ['a']));
            vi.mocked(userService.hasRole).mockResolvedValue(false);
            await expect(
                messagesService.sendMessage('intruder', { conversationId: 'conv-x', content: 'Hi' })
            ).rejects.toMatchObject({ status: 403 });
            expect(messagesDAL.createMessage).not.toHaveBeenCalled();
        });

        it('refuses staff on a non-SUPPORT thread they are not in', async () => {
            vi.mocked(messagesDAL.getConversationById).mockResolvedValue(thread('DIRECT', ['a', 'b']));
            vi.mocked(userService.hasRole).mockResolvedValue(true);
            await expect(
                messagesService.sendMessage('admin-user', { conversationId: 'conv-x', content: 'Hi' })
            ).rejects.toMatchObject({ status: 403 });
            expect(messagesDAL.createMessage).not.toHaveBeenCalled();
        });

        it('lets a participant post and names the other one as recipient', async () => {
            vi.mocked(messagesDAL.getConversationById).mockResolvedValue(thread('DIRECT', ['a', 'b']));
            vi.mocked(messagesDAL.createMessage).mockResolvedValue({ id: 'msg-1', createdAt: new Date() } as any);
            const result = await messagesService.sendMessage('a', { conversationId: 'conv-x', content: 'Hi' });
            expect(result.conversationId).toBe('conv-x');
            expect(messagesDAL.createMessage).toHaveBeenCalled();
            expect(messagesDAL.addParticipant).not.toHaveBeenCalled();
            expect(requesterAlertsService.onDriverMessage).toHaveBeenCalledWith(
                expect.objectContaining({ senderId: 'a', recipientId: 'b' })
            );
        });
    });

    describe('getOrCreateSupportConversation', () => {
        it('returns the existing thread without creating a new one', async () => {
            vi.mocked(messagesDAL.findSupportConversation).mockResolvedValue({ id: 'support-1' } as any);

            const result = await messagesService.getOrCreateSupportConversation('user-1');

            expect(result).toEqual({ conversationId: 'support-1', created: false });
            expect(messagesDAL.createConversation).not.toHaveBeenCalled();
        });

        it('creates a SUPPORT conversation on first use', async () => {
            vi.mocked(messagesDAL.findSupportConversation).mockResolvedValue(null as never);
            vi.mocked(messagesDAL.createConversation).mockResolvedValue({ id: 'nano-id' } as any);

            const result = await messagesService.getOrCreateSupportConversation('user-1');

            expect(messagesDAL.createConversation).toHaveBeenCalledWith(
                { id: 'nano-id', type: 'SUPPORT', listingId: null },
                ['user-1']
            );
            expect(result).toEqual({ conversationId: 'nano-id', created: true });
        });
    });

    describe('getInbox', () => {
        it('should return transformed conversations', async () => {
            vi.mocked(messagesDAL.getUserConversations).mockResolvedValue([
                {
                    id: 'conv-1',
                    participants: [
                        { user: { id: 'user-1' }, lastReadAt: new Date('2023-01-01') },
                        { user: { id: 'user-2' } }
                    ],
                    lastMessageAt: new Date('2023-01-02'),
                    messages: [{ content: 'Last msg' }]
                }
            ] as any);

            const result = await messagesService.getInbox('user-1', { page: 1, limit: 10 });
            
            expect(result.items[0].isUnread).toBe(true); // lastMessageAt > lastReadAt
            expect(result.items[0].lastMessage).toBe('Last msg');
        });
    });

    // client feedback 2026-11-19, #32: the pseudo reaches the inbox and the thread.
    describe('pseudo in the payload', () => {
        const nico = { id: 'user-2', name: 'Nicolas Martin', firstName: 'Nicolas', lastName: 'Martin', alias: 'Nico-Trans', image: null };

        it('hands the inbox the other participant with their alias', async () => {
            vi.mocked(messagesDAL.getUserConversations).mockResolvedValue([
                {
                    id: 'conv-1',
                    participants: [{ user: { id: 'user-1', alias: 'moi' } }, { user: nico }],
                    lastMessageAt: null,
                    messages: [],
                },
            ] as never);

            const { items } = await messagesService.getInbox('user-1', { page: 1, limit: 10 });

            expect(items[0].otherParticipant).toEqual(nico);
        });

        it('passes the search through, so the DAL can match the pseudo', async () => {
            vi.mocked(messagesDAL.getUserConversations).mockResolvedValue([]);

            await messagesService.getInbox('user-1', { page: 1, limit: 10, search: '@nico' });

            expect(messagesDAL.getUserConversations).toHaveBeenCalledWith('user-1', 10, 0, '@nico', 'all');
        });

        it('keeps the alias on the thread: the other participant and each sender', async () => {
            vi.mocked(messagesDAL.getConversationById).mockResolvedValue({
                id: 'conv-1',
                listingId: null,
                listing: null,
                participants: [
                    { user: { id: 'user-1', name: 'Moi', alias: null }, lastReadAt: null, lastClearedAt: null },
                    { user: nico, lastReadAt: null, lastClearedAt: null },
                ],
            } as never);
            vi.mocked(messagesDAL.getMessages).mockResolvedValue([
                { id: 'm1', senderId: 'user-2', content: 'Bonjour', createdAt: new Date(), sender: nico },
            ] as never);
            vi.mocked(reviewsService.getUserStats).mockResolvedValue({ average: 5, total: 1 } as never);

            const thread = await messagesService.getThread('user-1', 'conv-1', { page: 1, limit: 50 });

            expect(thread.otherParticipant).toMatchObject({ name: 'Nicolas Martin', alias: 'Nico-Trans' });
            expect(thread.messages[0].sender).toMatchObject({ alias: 'Nico-Trans' });
        });
    });

    // client feedback 2026-11-19, #26: conversations by the state of their job.
    describe('getInbox filter and counts', () => {
        beforeEach(() => {
            vi.mocked(messagesDAL.getUserConversations).mockResolvedValue([] as never);
        });

        it('reads every conversation when no filter is named', async () => {
            await messagesService.getInbox('user-1', { page: 1, limit: 10 });

            expect(messagesDAL.getUserConversations).toHaveBeenCalledWith(
                'user-1', 10, 0, undefined, 'all'
            );
        });

        it('hands the filter down with the search and the page', async () => {
            await messagesService.getInbox('user-1', {
                page: 3, limit: 20, search: 'Clamart', filter: 'active',
            });

            expect(messagesDAL.getUserConversations).toHaveBeenCalledWith(
                'user-1', 20, 40, 'Clamart', 'active'
            );
        });

        it('folds the per-status counts into the chips, for the caller only', async () => {
            vi.mocked(messagesDAL.countUserConversationsByListingStatus).mockResolvedValue([
                { status: 'open', count: 2 },
                { status: 'draft', count: 1 },
                { status: 'awarded', count: 1 },
                { status: 'in_progress', count: 3 },
                { status: 'completed', count: 4 },
                { status: 'cancelled', count: 1 },
                { status: null, count: 2 },
            ]);

            const counts = await messagesService.getInboxCounts('user-1');

            expect(messagesDAL.countUserConversationsByListingStatus).toHaveBeenCalledWith('user-1');
            expect(counts).toEqual({ all: 14, waiting: 3, active: 4, done: 5, none: 2 });
        });

        it('counts an empty inbox as zero under every chip', async () => {
            vi.mocked(messagesDAL.countUserConversationsByListingStatus).mockResolvedValue([]);

            expect(await messagesService.getInboxCounts('user-1')).toEqual({
                all: 0, waiting: 0, active: 0, done: 0, none: 0,
            });
        });
    });

    // client feedback #25/#31: the row names its job, at town level only.
    describe('getInbox listing projection', () => {
        const row = (listing: unknown, type = 'LISTING') => ([{
            id: 'conv-1',
            type,
            participants: [{ user: { id: 'user-1' } }, { user: { id: 'user-2' } }],
            lastMessageAt: null,
            messages: [],
            listing,
        }] as never);

        it('carries the towns, the dates and the status of the job', async () => {
            vi.mocked(messagesDAL.getUserConversations).mockResolvedValue(row({
                id: 'l-1', title: 'Canapé', reference: 100042, status: 'open',
                pickupCity: 'Paris', dropoffCity: 'Lyon',
                pickupFrom: new Date('2026-11-20T08:00:00Z'),
                pickupUntil: new Date('2026-11-20T18:00:00Z'),
                dropoffFrom: new Date('2026-11-22T08:00:00Z'),
                dropoffUntil: new Date('2026-11-22T18:00:00Z'),
                photos: [{ id: 'p', url: 'https://img/1.jpg', order: 0 }],
            }));

            const { items } = await messagesService.getInbox('user-1', { page: 1, limit: 10 });

            expect(items[0].type).toBe('LISTING');
            expect(items[0].listing).toEqual({
                id: 'l-1', title: 'Canapé', reference: 100042, status: 'open',
                pickupCity: 'Paris', dropoffCity: 'Lyon',
                pickupFrom: '2026-11-20T08:00:00.000Z',
                pickupUntil: '2026-11-20T18:00:00.000Z',
                dropoffFrom: '2026-11-22T08:00:00.000Z',
                dropoffUntil: '2026-11-22T18:00:00.000Z',
                photos: [{ url: 'https://img/1.jpg' }],
            });
        });

        it('lets nothing else through, whatever the read returns', async () => {
            vi.mocked(messagesDAL.getUserConversations).mockResolvedValue(row({
                id: 'l-1', title: 'Canapé', reference: 100042, status: 'open',
                pickupCity: 'Paris', dropoffCity: 'Lyon',
                pickupFrom: new Date(), pickupUntil: new Date(),
                dropoffFrom: new Date(), dropoffUntil: new Date(),
                photos: [],
                pickupAddress: '12 rue de la Paix', pickupPostalCode: '75002',
                pickupLat: 48.86, shipperId: 'user-2', budgetCents: 20000,
            }));

            const { items } = await messagesService.getInbox('user-1', { page: 1, limit: 10 });

            expect(Object.keys(items[0].listing ?? {}).sort()).toEqual([
                'dropoffCity', 'dropoffFrom', 'dropoffUntil', 'id', 'photos',
                'pickupCity', 'pickupFrom', 'pickupUntil', 'reference', 'status', 'title',
            ]);
        });

        it('says a support thread is one, and has no job', async () => {
            vi.mocked(messagesDAL.getUserConversations).mockResolvedValue(row(null, 'SUPPORT'));

            const { items } = await messagesService.getInbox('user-1', { page: 1, limit: 10 });

            expect(items[0].type).toBe('SUPPORT');
            expect(items[0].listing).toBeNull();
        });
    });

    describe('getThread read receipts', () => {
        beforeEach(() => {
            vi.mocked(messagesDAL.getConversationById).mockResolvedValue({
                id: 'conv-1',
                participants: [
                    { userId: 'user-1', user: { id: 'user-1' }, lastReadAt: null, lastClearedAt: null },
                    { userId: 'user-2', user: { id: 'user-2' }, lastReadAt: null, lastClearedAt: null },
                ],
            } as any);
            vi.mocked(messagesDAL.getMessages).mockResolvedValue([] as any);
        });

        it('marks the thread read on the first page', async () => {
            await messagesService.getThread('user-1', 'conv-1', { page: 1, limit: 50 });

            expect(messagesDAL.markAsRead).toHaveBeenCalledWith('conv-1', 'user-1');
        });

        it('does not mark it read when an admin is only viewing', async () => {
            // The write is visible to the other party as a read receipt, so an
            // impersonated view would tell them their message had been read by
            // somebody who never read it -- and it cannot be undone.
            await messagesService.getThread(
                'user-1', 'conv-1', { page: 1, limit: 50 }, { markRead: false }
            );

            expect(messagesDAL.markAsRead).not.toHaveBeenCalled();
        });
    });
});
