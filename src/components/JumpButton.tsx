import { Sparkles } from "lucide-react";

type JumpButtonProps = {
  disabled: boolean;
  onJump: () => void;
  label: string;
};

export function JumpButton({ disabled, onJump, label }: JumpButtonProps) {
  return (
    <button className="ui-button ui-button--jump" disabled={disabled} onPointerDown={onJump} type="button">
      <Sparkles aria-hidden="true" size={26} />
      <span>{label}</span>
    </button>
  );
}
