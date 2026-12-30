// Convert a plain string array into Dropdown-compatible options
export const toOptions = (arr) => arr.map((v) => ({ value: v, label: v }));

// Same, but with a custom label for the "all" filter option
export const toFilterOptions = (arr, allLabel = 'All') => [
  { value: 'all', label: allLabel },
  ...arr.map((v) => ({ value: v, label: v })),
];