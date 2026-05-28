import { useState } from "react";
import { Globe, X, Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LANGUAGES } from "./locales";
import { setLanguage } from "./index";

export default function LanguagePicker() {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const current = LANGUAGES.find(l => l.code === i18n.language) ?? LANGUAGES[0];

  const handleSelect = (code: string) => {
    setLanguage(code);
    setOpen(false);
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-3 py-2 w-full rounded-xl text-[#9ca3af] hover:bg-[#1f2937] hover:text-white transition-all text-sm"
        data-testid="btn-language-picker">
        <Globe size={15} />
        <span className="flex-1 text-left font-medium">{t("lang_label")}</span>
        <span className="text-xs">{current.flag} {current.native}</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center"
          onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
          <div className="relative bg-[#0d1117] rounded-t-3xl md:rounded-3xl border border-[#1f2937] w-full md:max-w-sm shadow-2xl overflow-hidden"
            onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#1f2937]">
              <div className="flex items-center gap-2">
                <Globe size={16} className="text-[#f59e0b]" />
                <h3 className="text-white font-bold">{t("lang_label")}</h3>
              </div>
              <button onClick={() => setOpen(false)}
                className="w-8 h-8 rounded-xl bg-[#1f2937] flex items-center justify-center text-[#6b7280] hover:text-white transition-colors">
                <X size={15} />
              </button>
            </div>

            {/* Language grid */}
            <div className="overflow-y-auto max-h-[70vh] p-3">
              <div className="grid grid-cols-2 gap-2">
                {LANGUAGES.map(lang => {
                  const isSelected = i18n.language === lang.code;
                  return (
                    <button
                      key={lang.code}
                      onClick={() => handleSelect(lang.code)}
                      className={`flex items-center gap-2.5 px-3 py-3 rounded-xl border transition-all text-left ${
                        isSelected
                          ? "border-[#f59e0b]/60 bg-[#f59e0b]/10 text-[#f59e0b]"
                          : "border-[#1f2937] bg-[#111827] text-[#9ca3af] hover:border-[#2d3748] hover:text-white"
                      }`}>
                      <span className="text-xl flex-shrink-0">{lang.flag}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold truncate" style={{ color: isSelected ? "#f59e0b" : undefined }}>{lang.native}</p>
                        <p className="text-[10px] text-[#6b7280] truncate">{lang.name}</p>
                      </div>
                      {isSelected && <Check size={12} className="text-[#f59e0b] flex-shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
