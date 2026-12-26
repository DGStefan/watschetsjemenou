import "./app.css";
import "./connection"; // koppelt de socket-events aan de store (side-effect)
import "./install"; // vangt het installatie-event van de browser op tijd op
import App from "./App.svelte";

const app = new App({
  target: document.getElementById("app")!,
});

export default app;
