import { TasksView } from "~/features/tasks";

export function meta() {
  return [{ title: "Tasks · Slate" }];
}

export default function TasksRoute() {
  return <TasksView />;
}
