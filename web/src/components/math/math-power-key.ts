/** Eventos de teclado que representam o operador de potência em um campo matemático. */
type PowerKeyEvent = Pick<KeyboardEvent,
  "key" | "code" | "shiftKey" | "ctrlKey" | "altKey" | "metaKey" | "isComposing"
>;

export function isPowerInput(text: string | null): boolean {
  return text === "^" || text === "ˆ" || text === "\u0302";
}

export function isPowerKey(event: PowerKeyEvent): boolean {
  if (event.ctrlKey || event.altKey || event.metaKey) return false;

  // ABNT2: Shift + tecla ~ (posição física Quote) é um acento circunflexo
  // morto. A tecla sem Shift é til e não deve ser convertida em potência.
  if (event.key === "Dead") {
    return event.shiftKey && event.code === "Quote";
  }

  return !event.isComposing && isPowerInput(event.key);
}

type PowerTextEvent = Pick<InputEvent,
  "data" | "inputType" | "isTrusted" | "cancelable" | "timeStamp"
>;

/**
 * Um teclado com acento morto pode gerar keydown e beforeinput para a mesma
 * tecla. Nunca abra outro expoente a partir do segundo evento ou de eventos
 * sintéticos emitidos pelo próprio MathLive.
 */
export function powerTextAction(
  event: PowerTextEvent, lastPowerKeyTime: number | null,
): "ignore" | "suppress" | "move" {
  if (!event.isTrusted || !["insertText", "insertCompositionText", "insertFromComposition"].includes(event.inputType)
    || !isPowerInput(event.data)) return "ignore";

  if (lastPowerKeyTime !== null && event.timeStamp >= lastPowerKeyTime
    && event.timeStamp - lastPowerKeyTime < 1000) return "suppress";

  return event.cancelable ? "move" : "ignore";
}
