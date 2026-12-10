import { api } from "@/lib/fetcher";
import type { SavedMessageView } from "@/server/dto/saved-messages.dto";

/** Client API for a person's own reusable messages (saved_messages_spec.md §3). */
export const savedMessagesApi = {
  list: () => api.get<SavedMessageView[]>("/api/saved-messages"),
  create: (body: string) => api.post<SavedMessageView>("/api/saved-messages", { body }),
  update: (id: string, body: string) =>
    api.patch<SavedMessageView>(`/api/saved-messages/${id}`, { body }),
  remove: (id: string) => api.delete<{ id: string }>(`/api/saved-messages/${id}`),
};
