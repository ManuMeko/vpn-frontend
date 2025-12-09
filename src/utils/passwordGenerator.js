// Utilidad para generar contraseñas seguras para que el administrador
// no tenga que inventarlas a mano.

export function generateSecurePassword(length = 14) {
  const lower = 'abcdefghijkmnopqrstuvwxyz'; // sin la l
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';  // sin I ni O
  const numbers = '23456789';               // sin 0 ni 1
  const symbols = '!@#$%^&*()-_=+[]{}';

  const all = lower + upper + numbers + symbols;

  let password = '';

  // Garantizamos al menos un carácter de cada tipo
  password += lower[Math.floor(Math.random() * lower.length)];
  password += upper[Math.floor(Math.random() * upper.length)];
  password += numbers[Math.floor(Math.random() * numbers.length)];
  password += symbols[Math.floor(Math.random() * symbols.length)];

  // Rellenamos hasta la longitud deseada
  for (let i = password.length; i < length; i++) {
    password += all[Math.floor(Math.random() * all.length)];
  }

  // Mezclamos el resultado para que no queden siempre en el mismo orden
  return password
    .split('')
    .sort(() => Math.random() - 0.5)
    .join('');
}
