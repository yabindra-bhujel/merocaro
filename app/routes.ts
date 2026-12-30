import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

export default [
  layout("routes/layout.tsx", [
    index("routes/home.tsx"),
    route("calendar", "routes/calendar.tsx"),
    route("tasks", "routes/tasks.tsx"),
    route("budget", "routes/budget.tsx"),
    route("notes", "routes/notes.tsx"),
    route("settings", "routes/settings.tsx"),
  ]),
] satisfies RouteConfig;
