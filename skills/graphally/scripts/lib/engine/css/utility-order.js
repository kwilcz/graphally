// Copyright (c) 2026 Kamil Wilczyński (kwilcz). Licensed under the Apache License, Version 2.0: see LICENSE.
// The order utility rules are written in, which is Tailwind's: by property, so that of two
// classes on one element the narrower wins wherever each was first written: pt-2 over p-4,
// border-t-0 over border, leading-6 over text-sm, rounded-tl-xl over rounded-t-none.
const ORDER =
  `visibility position inset inset-inline inset-block inset-inline-start inset-inline-end top right bottom left
isolation z-index order grid-column grid-column-start grid-column-end grid-row grid-row-start grid-row-end
margin margin-inline margin-block margin-inline-start margin-inline-end margin-top margin-right margin-bottom margin-left
box-sizing display aspect-ratio height max-height min-height width max-width min-width
flex flex-shrink flex-grow flex-basis border-collapse transform-origin translate scale rotate transform
list-style-position list-style-type grid-auto-columns grid-auto-flow grid-auto-rows
grid-template-columns grid-template-rows flex-direction flex-wrap place-content place-items align-content
align-items justify-content justify-items gap column-gap row-gap place-self align-self justify-self
overflow overflow-x overflow-y border-radius border-top-left-radius border-top-right-radius
border-bottom-right-radius border-bottom-left-radius border-width border-inline-width border-block-width
border-inline-start-width border-inline-end-width border-top-width border-right-width border-bottom-width
border-left-width border-style border-color border-inline-color border-block-color border-inline-start-color
border-inline-end-color border-top-color border-right-color border-bottom-color border-left-color
background-color background-image background fill stroke stroke-width object-fit object-position
padding padding-inline padding-block padding-inline-start padding-inline-end padding-top padding-right
padding-bottom padding-left text-align text-indent vertical-align font-family font-size line-height font-weight
letter-spacing text-wrap overflow-wrap word-break text-overflow white-space color text-transform font-style
font-variant-numeric text-decoration-line text-decoration-color text-decoration-style text-decoration-thickness
text-underline-offset opacity box-shadow outline-style outline-width outline-offset outline-color filter content`
    .split(/\s+/)
    .reduce((ranks, property, index) => ranks.set(property, index), new Map());

// Where a rule sorts: at the first of its properties in the order. Custom properties (a ring's
// colour, a gradient's stop) have no place of their own and come last, in the order written.
export function rankOf(declarations) {
  const properties = declarations.split(';').map((declaration) => declaration.split(':')[0].trim());
  const ranks = properties.map((property) => ORDER.get(property)).filter((rank) => rank !== undefined);
  return ranks.length ? Math.min(...ranks) : ORDER.size;
}
