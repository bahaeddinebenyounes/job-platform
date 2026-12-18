import { prisma } from "@/lib/prisma";

// [name, governorate, latitude, longitude] (approximate city centres)
const PLACES: [string, string, number, number][] = [
  ["Tunis", "Tunis", 36.8065, 10.1815],
  ["Ariana", "Ariana", 36.8665, 10.1647],
  ["Ben Arous", "Ben Arous", 36.7531, 10.2189],
  ["La Manouba", "Manouba", 36.8101, 10.0863],
  ["Nabeul", "Nabeul", 36.4513, 10.7357],
  ["Hammamet", "Nabeul", 36.4, 10.6167],
  ["Kélibia", "Nabeul", 36.8475, 11.0939],
  ["Zaghouan", "Zaghouan", 36.4029, 10.1429],
  ["Bizerte", "Bizerte", 37.2744, 9.8739],
  ["Menzel Bourguiba", "Bizerte", 37.1553, 9.7861],
  ["Béja", "Béja", 36.7256, 9.1817],
  ["Jendouba", "Jendouba", 36.5011, 8.7802],
  ["Le Kef", "Le Kef", 36.1822, 8.7148],
  ["Siliana", "Siliana", 36.0849, 9.3708],
  ["Sousse", "Sousse", 35.8256, 10.6084],
  ["Monastir", "Monastir", 35.7643, 10.8113],
  ["Mahdia", "Mahdia", 35.5047, 11.0622],
  ["Sfax", "Sfax", 34.7406, 10.7603],
  ["Kairouan", "Kairouan", 35.6781, 10.0963],
  ["Kasserine", "Kasserine", 35.1676, 8.8365],
  ["Sidi Bouzid", "Sidi Bouzid", 35.0382, 9.4849],
  ["Gafsa", "Gafsa", 34.425, 8.7842],
  ["Métlaoui", "Gafsa", 34.3225, 8.4008],
  ["Tozeur", "Tozeur", 33.9197, 8.1335],
  ["Kébili", "Kébili", 33.7044, 8.969],
  ["Gabès", "Gabès", 33.8815, 10.0982],
  ["Médenine", "Médenine", 33.3549, 10.5055],
  ["Houmt Souk", "Médenine", 33.875, 10.8575],
  ["Zarzis", "Médenine", 33.5039, 11.1122],
  ["Tataouine", "Tataouine", 32.9297, 10.4518],
];

async function main() {
  for (const [name, governorate, latitude, longitude] of PLACES) {
    await prisma.place.upsert({
      where: { governorate_name: { governorate, name } },
      update: { latitude, longitude },
      create: { name, governorate, latitude, longitude },
    });
  }
  console.log(`${PLACES.length} places ready`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });