// Every page of the local server loads this. The editor itself comes only where there is something to edit.
// The prototype's pages (#stage) start it themselves.
if (document.querySelector("[data-text]") && !document.getElementById("stage")) {
  const [{ attach }, answer] = await Promise.all([import("./client"), fetch("/__copy")]);
  attach(document.body, await answer.json());
}
export {};
