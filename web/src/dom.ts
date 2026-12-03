// Piccolo aiuto per creare elementi senza innerHTML: i testi degli utenti finiscono
// sempre in textContent, quindi niente HTML iniettato.

type Props = {
  class?: string;
  onClick?: (e: MouseEvent) => void;
  attrs?: Record<string, string>;
};

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props = {},
  ...children: (Node | string | null | false)[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (props.class) el.className = props.class;
  const onClick = props.onClick;
  if (onClick) el.addEventListener("click", (e) => onClick(e as MouseEvent));
  for (const [k, v] of Object.entries(props.attrs ?? {})) el.setAttribute(k, v);
  for (const child of children) {
    if (child === null || child === false) continue;
    el.append(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return el;
}

export function toast(text: string) {
  const el = h("div", { class: "toast" }, text);
  document.body.append(el);
  setTimeout(() => el.remove(), 3500);
}
