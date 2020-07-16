const getRandomInt = (length: number): string =>
  String(Math.floor(Math.random() * Math.floor(Math.pow(10, length) - 1))).padStart(length, '0');

export default getRandomInt;
