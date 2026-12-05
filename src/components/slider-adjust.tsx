export function SliderAdjustToggle({
  id,
  checked,
  onChange,
}: {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label htmlFor={id} className="flex min-h-11 items-center gap-3 text-base font-medium">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      Adjust with sliders
    </label>
  );
}

export function sliderAdjustClass(enabled: boolean) {
  return enabled ? "min-h-11 w-full accent-primary" : "pointer-events-none min-h-11 w-full accent-primary";
}
