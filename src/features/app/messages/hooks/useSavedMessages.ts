import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { savedMessagesApi } from "../api/saved-messages.api";

const KEY = ["messages", "saved"] as const;

/**
 * The person's own reusable messages. Read only while the list is open: the
 * first read is also what writes the starter messages, and there is no reason
 * to do that for someone who never opens it.
 */
export function useSavedMessages(enabled: boolean) {
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: KEY });

  const list = useQuery({ queryKey: KEY, queryFn: savedMessagesApi.list, enabled });
  const create = useMutation({ mutationFn: savedMessagesApi.create, onSuccess: refresh });
  const update = useMutation({
    mutationFn: ({ id, body }: { id: string; body: string }) => savedMessagesApi.update(id, body),
    onSuccess: refresh,
  });
  const remove = useMutation({ mutationFn: savedMessagesApi.remove, onSuccess: refresh });

  return { list, create, update, remove };
}
