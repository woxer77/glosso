export interface WordPopoverTargetRect {
  top: number;
  left: number;
  bottom: number;
  right: number;
  width: number;
  height: number;
}

export interface WordPopoverItemData {
  text: string;
  type: "word" | "expression";
  contextSentence: string;
}
