import { toast } from "@/components/ui/toast";

type NotifyOptions = {
  description?: string;
  id?: string;
  action?: { label: string; onClick: () => void };
};

function notify(
  type: "success" | "warning" | "error",
  title: string,
  { description, id, action }: NotifyOptions = {},
) {
  toast.add({
    id,
    type,
    title,
    description,
    priority: type === "error" ? "high" : "low",
    timeout: type === "error" ? 8000 : 5000,
    actionProps: action
      ? { children: action.label, onClick: action.onClick }
      : undefined,
  });
}

export function notifySuccess(title: string, options?: NotifyOptions) {
  notify("success", title, options);
}

export function notifyWarning(title: string, options?: NotifyOptions) {
  notify("warning", title, options);
}

export function notifyError(title: string, options?: NotifyOptions) {
  notify("error", title, options);
}
