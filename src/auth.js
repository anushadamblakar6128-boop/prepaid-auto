const USERS = "sa-users", SESSION = "sa-session";

export const ROLES = {
  passenger: "Passenger", driver: "Auto Driver", police: "Police Administrator",
  staff1: "Staff 1: Documents", staff2: "Staff 2: Fares and permits",
  staff3: "Staff 3: Complaints", super: "Super Administrator"
};

export const getUsers = () => JSON.parse(localStorage.getItem(USERS) || "[]");
const saveUsers = list => localStorage.setItem(USERS, JSON.stringify(list));

const toHex = bytes => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, "0")).join("");

async function hash(password, salt) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 100000 }, key, 256);
  return toHex(bits);
}

export function check(phone, password) {
  if (!/^\d{10}$/.test(phone)) return "Enter a 10 digit phone number";
  if (password.length < 8) return "Password needs at least 8 characters";
  return "";
}

export async function register({ name, phone, password, role, reg }) {
  const error = !name.trim() ? "Enter a name" : check(phone, password);
  if (error) throw new Error(error);
  if (getUsers().some(u => u.phone === phone)) throw new Error("This phone number is already registered");
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  const user = { name: name.trim(), phone, role, reg, salt, hash: await hash(password, salt), active: true };
  saveUsers([...getUsers(), user]);
  return user;
}

export async function login(phone, password) {
  const user = getUsers().find(u => u.phone === phone);
  if (!user || user.hash !== await hash(password, user.salt)) throw new Error("Wrong phone number or password");
  if (!user.active) throw new Error("This account is disabled");
  sessionStorage.setItem(SESSION, phone);
  return user;
}

export const currentUser = () => getUsers().find(u => u.active && u.phone === sessionStorage.getItem(SESSION));
export const logout = () => sessionStorage.removeItem(SESSION);
export const setActive = (phone, active) => saveUsers(getUsers().map(u => (u.phone === phone ? { ...u, active } : u)));