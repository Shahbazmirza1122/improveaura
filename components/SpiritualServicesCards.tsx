import React from "react";
import { Link } from "react-router-dom";

interface SpiritualCard {
  title: string;
  description: string;
  image: string;
  href: string;
  buttonText: string;
}

const cards: SpiritualCard[] = [
  {
    title: "ISTIKHARA",
    description:
      "Seek divine guidance through the blessed practice of Istikhara. Let Allah illuminate the right path in every important decision of your life.",
    image:
      "https://images.unsplash.com/photo-1609599006353-e629aaabfeae?auto=format&fit=crop&w=800&q=80",
    href: "/istikhara",
    buttonText: "Send Istikhara Request",
  },
  {
    title: "DUA PROGRAM",
    description:
      "Connect directly with Allah through our collective and personalized Dua Program for health, rizq, protection, and peace of mind.",
    image:
      "https://images.unsplash.com/photo-1542810634-71277d95dcbb?auto=format&fit=crop&w=800&q=80",
    href: "/dua",
    buttonText: "Send Pray Request",
  },
  {
    title: "ISM-E-AZAM",
    description:
      "Uncover the magnificent spiritual power of Ism-e-Azam calculated specifically according to your and family members' names for valid desires.",
    image:
      "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=800&q=80",
    href: "/ism-e-azam",
    buttonText: "Send Isme Azam Request",
  },
];

export default function SpiritualServicesCards() {
  return (
    <section className="w-full bg-[#f8f9fa] py-16 px-4 sm:px-8 lg:px-12 border-b border-gray-200">
      {/* Section heading */}
      <div className="w-full max-w-7xl mx-auto text-center mb-12">
        <p className="text-xs uppercase tracking-[0.3em] text-[#9e164a] font-bold mb-2">
          ROOHANI KHIDMAT
        </p>
        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-gray-900 leading-tight">
          Istikhara, Dua & Ism-e-Azam
        </h2>
        <div className="mt-4 mx-auto h-1 w-20 bg-[#9e164a] rounded-full" />
      </div>

      {/* Cards grid */}
      <div className="w-full max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
        {cards.map((card) => (
          <div
            key={card.title}
            className="group flex flex-col rounded-2xl sm:rounded-3xl bg-white border border-gray-200 overflow-hidden shadow-md hover:shadow-2xl transition-all duration-300 hover:-translate-y-1.5"
          >
            {/* Top Image */}
            <div className="relative w-full h-52 sm:h-56 overflow-hidden bg-slate-100">
              <img
                src={card.image}
                alt={card.title}
                className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent pointer-events-none" />
            </div>

            {/* Bottom Content with White Background */}
            <div className="p-6 sm:p-7 flex flex-col flex-1 justify-between bg-white">
              <div>
                <h3 className="text-2xl font-serif font-black tracking-wider text-black uppercase mb-3">
                  {card.title}
                </h3>
                <p className="text-slate-700 text-sm sm:text-base leading-relaxed mb-6 font-normal">
                  {card.description}
                </p>
              </div>

              <div>
                <Link
                  to={card.href}
                  className="inline-flex items-center justify-center bg-[#9e164a] hover:bg-[#7d1139] text-white text-sm sm:text-base font-semibold px-6 py-2.5 sm:py-3 rounded-full shadow hover:shadow-md transition-all duration-200"
                >
                  {card.buttonText}
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
