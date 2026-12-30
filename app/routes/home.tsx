import { Navigate } from "react-router";

export function meta() {
  return [{ title: "Slate" }];
}

export default function HomeRoute() {
  return <Navigate to="/calendar" replace />;
}
