import { useQuery } from "@tanstack/react-query";

import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";

export type TopicRow = {
  id: string;
  title: string;
  description: string;
  category: string;
  user_id: string | null;
};

export function useTopics() {
  return useQuery({
    queryKey: ["topics"],
    queryFn: async (): Promise<TopicRow[]> => {
      const { data, error } = await supabase
        .from("topics")
        .select("id, title, description, category, user_id")
        .order("title");
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function TopicPicker({
  value,
  onChange,
  label = "Topic",
}: {
  value: string | undefined;
  onChange: (id: string) => void;
  label?: string;
}) {
  const { data: topics = [], isLoading } = useTopics();

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Select value={value ?? ""} onValueChange={onChange} disabled={isLoading}>
        <SelectTrigger>
          <SelectValue placeholder={isLoading ? "Loading topics…" : "Choose a topic"} />
        </SelectTrigger>
        <SelectContent>
          {topics.map((topic) => (
            <SelectItem key={topic.id} value={topic.id}>
              {topic.title}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
