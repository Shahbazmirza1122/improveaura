import React from 'react';
import DynamicSection from './DynamicSection';
import SpotlightArticle from './SpotlightArticle';
import { ElementorRenderer } from './elementor/ElementorRenderer';
import { type PageSection } from '../types';

interface Props {
  sections: PageSection[];
}

// Same de-dupe DynamicSection already applies to an Elementor section's
// elements (two identical, back-to-back buttons collapse to one) — needed
// here too since the banner can get split off from the rest of the same
// section's elements.
const dedupeButtons = (elements: any[]) =>
  elements.filter((el: any, idx: number, arr: any[]) => {
    if (el.type === 'button') {
      const prev = arr[idx - 1];
      if (
        prev &&
        prev.type === 'button' &&
        (prev.data?.buttonText || '').trim() === (el.data?.buttonText || '').trim() &&
        (prev.data?.buttonLink || '').trim() === (el.data?.buttonLink || '').trim()
      ) {
        return false;
      }
    }
    return true;
  });

// Renders a page's designed sections with the Spotlight Article (the latest
// published blog post) injected directly below the banner. A page is
// usually built as ONE Elementor section bundling the hero image together
// with everything else on the page (search bar, featured grid, CTA, etc.),
// so "below the banner" means after that section's FIRST element, not after
// the whole section — otherwise the spotlight lands at the bottom of the
// page instead of near the top.
const PageSectionsWithSpotlight: React.FC<Props> = ({ sections }) => {
  if (sections.length === 0) return null;

  const [first, ...rest] = sections;
  const restNodes = rest.map((section) => <DynamicSection key={section.id} section={section} />);

  const rawElements = first.config?.elements;
  if (Array.isArray(rawElements) && rawElements.length > 1) {
    const elements = dedupeButtons(rawElements);
    return (
      <>
        <section className="w-full overflow-hidden" id={`section-${first.id}`}>
          <ElementorRenderer blocks={elements.slice(0, 1)} />
        </section>
        <SpotlightArticle />
        <section className="w-full overflow-hidden" id={`section-${first.id}-rest`}>
          <ElementorRenderer blocks={elements.slice(1)} />
        </section>
        {restNodes}
      </>
    );
  }

  return (
    <>
      <DynamicSection section={first} />
      <SpotlightArticle />
      {restNodes}
    </>
  );
};

export default PageSectionsWithSpotlight;
