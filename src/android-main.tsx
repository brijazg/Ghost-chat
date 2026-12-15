import { createRoot } from "react-dom/client";
import { GhostApp } from "./components/ghost/shell";

document.documentElement.classList.add("apk");

const root = document.getElementById("root");
if (!root) throw new Error("Missing root");
createRoot(root).render(<GhostApp />);
