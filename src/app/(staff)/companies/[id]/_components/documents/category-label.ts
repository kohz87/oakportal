// "ACCOUNTS_PAYABLE" becomes "Accounts payable".
export function categoryLabel(value: string): string {
  const words = value.toLowerCase().split("_").join(" ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}
