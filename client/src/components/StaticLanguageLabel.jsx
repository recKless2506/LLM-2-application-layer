export default function StaticLanguageLabel({ label }) {
  return (
    <span className="lang-select lang-select--static" aria-label={`Исходный язык: ${label}`}>
      <span className="lang-select__label">{label}</span>
    </span>
  );
}
