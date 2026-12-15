type GhostBridge = {
  share: (title: string, text: string) => void;
  copy: (text: string) => void;
};

function bridge(): GhostBridge | null {
  if (typeof window === "undefined") return null;
  const host = window as Window & { GhostAndroid?: GhostBridge };
  return host.GhostAndroid ?? null;
}

export async function copyText(text: string): Promise<boolean> {
  const native = bridge();
  if (native) {
    native.copy(text);
    return true;
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "true");
      area.style.position = "fixed";
      area.style.left = "-9999px";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export async function shareText(title: string, text: string): Promise<"shared" | "copied" | "failed"> {
  const native = bridge();
  if (native) {
    native.share(title, text);
    return "shared";
  }
  if (typeof navigator !== "undefined" && navigator.share) {
    try {
      await navigator.share({ title, text });
      return "shared";
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return "failed";
    }
  }
  return (await copyText(text)) ? "copied" : "failed";
}
