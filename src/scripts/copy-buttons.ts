// Each button[data-copy] copies its text and says so in #copy-status.
for (const button of document.querySelectorAll<HTMLButtonElement>("button[data-copy]")) {
  button.addEventListener("click", async () => {
    const status = document.querySelector("#copy-status");
    let said = "Copied";
    try {
      await navigator.clipboard.writeText(button.dataset.copy ?? "");
    } catch {
      // The browser refused the clipboard: select the command so the visitor can copy it.
      const command = button.parentElement?.querySelector("pre");
      if (command) getSelection()?.selectAllChildren(command);
      said = "Selected";
    }
    button.textContent = said;
    if (status) status.textContent = said;
    setTimeout(() => {
      button.textContent = "Copy";
      if (status) status.textContent = "";
    }, 1600);
  });
}

export {};
