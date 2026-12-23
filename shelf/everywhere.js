// RAMen Shelf: where this shelf is, for the line under its name: in this browser only, or on all the person's devices
// (RAMen Pro). RAMen for Chrome and the RAMen app use it; how each of them reaches the person's RAMen comes in with o.
import { h, icon } from "./ui.js";

/** o: { run() -> the state (sync.js; "signin" when there is no account), signIn() -> done?, plans: where to get Pro ("" in
 * the phone apps), draw(): the line changed, got(): things came from elsewhere }
 * -> { line() -> what to show, go() (bring it together now), heard(state) (it was, elsewhere) } */
export function everywhere(o) {
  let now = { state: "" };
  const press = (text, onclick) => h("button.link", { type: "button", onclick }, text);
  const heard = (r) => { if (!r || !r.state) return; const was = `${now.state}${now.text}${now.stuck}`; now = r; if (r.got) o.got(); else if (was !== `${r.state}${r.text}${r.stuck}`) o.draw(); };
  const go = async () => heard(await o.run());
  const line = () => {
    const one = now.stuck === 1, left = now.stuck ? `${one ? "One thing is" : `${now.stuck} things are`} too big for that and ${one ? "stays" : "stay"} in this browser.` : "";
    if (now.state === "ok") return [icon("tick"), "On all your devices.", left && ` ${left}`];
    if (now.state === "signin") return ["Kept in this browser. ", press("Have it on every device", async () => { if (await o.signIn()) go(); })];
    if (now.state === "free" && o.plans) return ["Kept in this browser. ", h("a", { href: o.plans, target: "_blank", rel: "noopener" }, "Have it on every device with RAMen Pro")];
    if (now.state === "off") return ["Kept in this browser for now. ", now.text ? `${now.text.replace(/\s*(?:check the connection and )?try again[^.]*\.$/i, "")} ` : "", press("Try again", go)];
    return ["Kept in this browser."];
  };
  return { line, go, heard, get state() { return now.state; } };
}
