const fs = require('fs');
let content = fs.readFileSync('pages/Home.tsx', 'utf8');

const startMarker = '              {/* Overlay */}';
const endMarker = '          </div>\n        )\n      })}';

const startIndex = content.indexOf(startMarker);
const endIndex = content.indexOf(endMarker);

console.log('startIndex:', startIndex, 'endIndex:', endIndex);

if (startIndex !== -1 && endIndex !== -1) {
  const replacement = `              {/* Contained Hero Content Wrapper */}
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-20">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                  {/* Left Column: Heading, Subtitle & Action Buttons */}
                  <div className="lg:col-span-7 pt-2 md:pt-4">
                    {/* Breadcrumb / Category Tag */}
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs font-semibold text-slate-200 mb-4 sm:mb-6 shadow-sm">
                      <Sparkles size={14} className="text-amber-400 animate-pulse" />
                      <span>Rohani Ilaj & Collective Dua Portal</span>
                    </div>

                    {/* Main Sacred Heading */}
                    <div className={\`text-2xl sm:text-4xl md:text-5xl lg:text-[44px] font-serif font-bold text-white mb-3 md:mb-5 drop-shadow-2xl leading-[1.2] uppercase tracking-wide \${headingAnimClass}\`}>
                      {isHeadingTypewriter ? (
                        <TypewriterText text={slide.title} infinite={isHeadingInfinite} speed={config.typewriterSpeed === 'fast' ? 20 : config.typewriterSpeed === 'slow' ? 80 : config.typewriterSpeed === 'very-slow' ? 150 : 50} className="w-full" />
                      ) : (
                        <h1 className="w-max max-w-full">{slide.title}</h1>
                      )}
                    </div>

                    {/* Subtitle */}
                    <div className={\`text-sm sm:text-base md:text-lg text-slate-200 font-light leading-relaxed drop-shadow-lg max-w-xl mb-6 md:mb-8 \${textAnimClass}\`}>
                      {isTextTypewriter ? (
                        <TypewriterText text={slide.subtitle} infinite={isTextInfinite} speed={config.typewriterSpeed === 'fast' ? 15 : config.typewriterSpeed === 'slow' ? 60 : config.typewriterSpeed === 'very-slow' ? 100 : 30} className="w-full" />
                      ) : (
                        <p>{slide.subtitle}</p>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                      <a
                        href={slide.linkTarget || "#services"}
                        className="inline-flex items-center justify-center gap-2 bg-[#9e164a] hover:bg-[#7d1139] text-white font-bold py-3 px-6 sm:py-3.5 sm:px-8 rounded-full shadow-[0_10px_25px_rgba(158,22,74,0.4)] transition transform hover:scale-105 active:scale-95 text-xs sm:text-sm md:text-base cursor-pointer"
                      >
                        <span>{slide.cta || "Book Free Consultation"}</span>
                        <ArrowRight className="w-4 h-4 md:w-5 md:h-5" />
                      </a>
                      <a
                        href="#about"
                        className="inline-flex items-center justify-center bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/25 text-white font-bold py-3 px-6 sm:py-3.5 sm:px-8 rounded-full transition transform hover:scale-105 active:scale-95 text-xs sm:text-sm md:text-base cursor-pointer"
                      >
                        Our Story
                      </a>
                    </div>
                  </div>

                  {/* Right Column: Odometer Counter Card */}
                  <div className="lg:col-span-5">
                    <div className="bg-white/[0.08] backdrop-blur-xl border border-white/20 rounded-3xl p-6 sm:p-7 shadow-[0_20px_50px_rgba(0,0,0,0.4)] relative overflow-hidden group hover:border-[#9e164a]/50 transition-all duration-300">
                      {/* Decorative ambient glow */}
                      <div className="absolute -top-20 -right-20 w-44 h-44 bg-[#9e164a]/20 rounded-full blur-3xl pointer-events-none" />

                      {/* Header Badge */}
                      <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10 text-xs uppercase tracking-wider font-bold text-slate-300">
                        <span className="flex items-center gap-2">
                          <span className="relative flex h-2.5 w-2.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                          </span>
                          Live Dua Counter
                        </span>
                        <span className="text-amber-300 font-semibold">Real-Time Stats</span>
                      </div>

                      {/* Odometer Digit Boxes Counter */}
                      <div className="flex items-center justify-center gap-1.5 sm:gap-2 my-4">
                        <div className="w-9 h-12 sm:w-11 sm:h-14 bg-white text-slate-900 rounded-xl shadow-lg border border-slate-200 flex items-center justify-center font-mono font-black text-xl sm:text-3xl">
                          2
                        </div>
                        <span className="text-xl sm:text-2xl font-bold text-white/80 pb-2">,</span>
                        <div className="w-9 h-12 sm:w-11 sm:h-14 bg-white text-slate-900 rounded-xl shadow-lg border border-slate-200 flex items-center justify-center font-mono font-black text-xl sm:text-3xl">
                          4
                        </div>
                        <div className="w-9 h-12 sm:w-11 sm:h-14 bg-white text-slate-900 rounded-xl shadow-lg border border-slate-200 flex items-center justify-center font-mono font-black text-xl sm:text-3xl">
                          8
                        </div>
                        <div className="w-9 h-12 sm:w-11 sm:h-14 bg-white text-slate-900 rounded-xl shadow-lg border border-slate-200 flex items-center justify-center font-mono font-black text-xl sm:text-3xl">
                          5
                        </div>
                        <div className="w-9 h-12 sm:w-11 sm:h-14 bg-white text-slate-900 rounded-xl shadow-lg border border-slate-200 flex items-center justify-center font-mono font-black text-xl sm:text-3xl">
                          0
                        </div>
                      </div>

                      {/* Message requested by the user */}
                      <p className="text-center text-xs sm:text-sm text-slate-200 font-medium leading-relaxed my-4">
                        Ab tak <strong className="text-amber-300 font-bold">24,850+</strong> afrad dua mein shamil ho gaye hain. Agar aap bhi dua mein shamil hona chahte hain toh shamil hon.
                      </p>

                      {/* CTA Button */}
                      <Link
                        to="/dua"
                        className="flex items-center justify-center gap-2 w-full bg-[#9e164a] hover:bg-[#7d1139] text-white font-sans font-bold uppercase tracking-wider text-xs sm:text-sm py-3.5 px-6 rounded-full shadow-[0_10px_25px_rgba(158,22,74,0.4)] transition-all transform hover:scale-[1.02] active:scale-95"
                      >
                        <span>Dua Mein Shamil Hon</span>
                        <ArrowRight size={16} />
                      </Link>

                      {/* Footer Note */}
                      <div className="flex items-center justify-center gap-3 mt-3.5 pt-3 border-t border-white/10 text-[11px] text-slate-400 font-medium">
                        <span>✓ Muft Rohani Dua</span>
                        <span>•</span>
                        <span>✓ Quranic Wazaif</span>
                        <span>•</span>
                        <span>✓ 100% Ba-Pardah</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>`;

  content = content.substring(0, startIndex) + replacement + content.substring(endIndex + '          </div>'.length);
  fs.writeFileSync('pages/Home.tsx', content, 'utf8');
  console.log('Successfully updated hero section in pages/Home.tsx');
} else {
  console.error('Markers not found');
}
