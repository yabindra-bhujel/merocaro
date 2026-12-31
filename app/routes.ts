import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

export default [
  layout("routes/layout.tsx", [
    index("routes/home.tsx"),
    route("calendar", "routes/calendar.tsx"),
    route("date-tools", "routes/date-tools.tsx"),
    route("date-tools/converter", "routes/date-tools-converter.tsx"),
    route("date-tools/calculator", "routes/date-tools-calculator.tsx"),
    route("tasks", "routes/tasks.tsx"),
    route("budget", "routes/budget.tsx"),
    route("notes", "routes/notes.tsx"),
    route("settings", "routes/settings.tsx"),
  ]),
] satisfies RouteConfig;
