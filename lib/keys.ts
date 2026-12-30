// The letter a key stands for in the city's shortcuts. Movement follows the place of the
// key (WASD on any layout); other shortcuts follow the letter printed on it, and keyboards
// without Latin letters fall back to the place of the key.
export function keyName({ key, code }: { key: string; code: string }) {
  const place = /^Key[A-Z]$/.test(code) ? code[3].toLowerCase() : "";
  if ("wasd".includes(place) && place) return place;
  const letter = key.toLowerCase();
  return /^[a-z]$/.test(letter) && !"wasd".includes(letter) ? letter : place || letter;
}
