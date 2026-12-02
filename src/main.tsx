import { createRoot } from "react-dom/client";
import Portfolio from "./portfolio";
import Admin from "./admin/panel";
import profile from "../content/profile.json";
import "./globals.css";

const admin = location.pathname.replace(/\/$/, "") === "/admin";
document.title =
  profile.name + (admin ? " · Project admin" : " · Engineering Portfolio");
createRoot(document.getElementById("root")!).render(
  admin ? (
    <main className="admin">
      <a href="/">{profile.name} / Portfolio</a>
      <h1>Project admin</h1>
      <Admin />
    </main>
  ) : (
    <Portfolio published={[]} />
  ),
);
