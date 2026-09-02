import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import { PrismaClient, DocumentType } from "@prisma/client";

const prisma = new PrismaClient();

const STORAGE_ROOT = path.join(process.cwd(), "storage", "uploads");

async function seedFile(clientId: string, name: string, content: string) {
  const dir = path.join(STORAGE_ROOT, clientId);
  await mkdir(dir, { recursive: true });
  const key = `${crypto.randomUUID()}-${name}`;
  await writeFile(path.join(dir, key), content, "utf8");
  return { key: `${clientId}/${key}`, fileName: name, fileSize: Buffer.byteLength(content) };
}

type FirmSeed = {
  firmName: string;
  plan: "STARTER" | "PROFESSIONAL" | "ENTERPRISE";
  clientLimit: number;
  adminEmail: string;
  adminName: string;
  clients: { name: string; contactPerson: string; loginEmail: string }[];
};

const FIRMS: FirmSeed[] = [
  {
    firmName: "Studio ABC",
    plan: "PROFESSIONAL",
    clientLimit: 100,
    adminEmail: "kontabilisti@example.com",
    adminName: "Kontabilisti (Studio ABC)",
    clients: [
      { name: "ABC SH.P.K.", contactPerson: "Elira Hoxha", loginEmail: "abc@example.com" },
      { name: "XYZ SH.P.K.", contactPerson: "Genti Krasniqi", loginEmail: "xyz@example.com" },
      { name: "Beta SH.P.K.", contactPerson: "Mira Shala", loginEmail: "beta@example.com" },
      { name: "Delta SH.P.K.", contactPerson: "Blerim Gashi", loginEmail: "delta@example.com" },
    ],
  },
  {
    firmName: "Firma Kontabël B",
    plan: "STARTER",
    clientLimit: 25,
    adminEmail: "kontabilisti-b@example.com",
    adminName: "Kontabilisti (Firma B)",
    clients: [
      { name: "X1 SH.P.K.", contactPerson: "Ana Berisha", loginEmail: "x1@example.com" },
      { name: "X2 SH.P.K.", contactPerson: "Dritan Rama", loginEmail: "x2@example.com" },
      { name: "X3 SH.P.K.", contactPerson: "Lira Krasniqi", loginEmail: "x3@example.com" },
    ],
  },
];

const CLIENT_PASSWORD = "klient123";
const ADMIN_PASSWORD = "admin123";

async function main() {
  const adminPasswordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
  const clientPasswordHash = await bcrypt.hash(CLIENT_PASSWORD, 10);
  const docTypes: DocumentType[] = ["INVOICE", "EXPENSE", "DOCUMENT"];

  const ownerEmail = "freskimkerolli9@gmail.com";
  const ownerPassword = "EuOD0u4y1I6Y";
  const existingOwner = await prisma.owner.findUnique({ where: { email: ownerEmail } });
  if (!existingOwner) {
    await prisma.owner.create({
      data: {
        name: "Pronari i Platformës",
        email: ownerEmail,
        passwordHash: await bcrypt.hash(ownerPassword, 10),
      },
    });
    console.log(`Owner u krijua: ${ownerEmail} / ${ownerPassword}`);
  }

  for (const firmSeed of FIRMS) {
    const existingAdmin = await prisma.user.findUnique({ where: { email: firmSeed.adminEmail } });
    if (existingAdmin) {
      console.log(`Firma "${firmSeed.firmName}" ekziston tashmë, po kalohet.`);
      continue;
    }

    const firm = await prisma.firm.create({
      data: {
        name: firmSeed.firmName,
        plan: firmSeed.plan,
        clientLimit: firmSeed.clientLimit,
        contactEmail: firmSeed.adminEmail,
        users: {
          create: {
            name: firmSeed.adminName,
            email: firmSeed.adminEmail,
            passwordHash: adminPasswordHash,
            role: "ADMIN",
          },
        },
      },
    });

    for (const [index, c] of firmSeed.clients.entries()) {
      const client = await prisma.client.create({
        data: {
          firmId: firm.id,
          name: c.name,
          contactPerson: c.contactPerson,
          email: c.loginEmail,
          users: {
            create: {
              firmId: firm.id,
              name: c.contactPerson,
              email: c.loginEmail,
              passwordHash: clientPasswordHash,
              role: "CLIENT",
            },
          },
        },
        include: { users: true },
      });
      const clientUser = client.users[0];

      const docCount = 3 + (index % 2); // 3 or 4 docs per client
      for (let i = 0; i < docCount; i++) {
        const type = docTypes[i % docTypes.length];
        const file = await seedFile(
          client.id,
          `${type.toLowerCase()}-${i + 1}.txt`,
          `Dokument demo (${type}) për ${c.name}`
        );
        await prisma.document.create({
          data: {
            clientId: client.id,
            type,
            fileName: file.fileName,
            fileUrl: file.key,
            fileSize: file.fileSize,
            mimeType: "text/plain",
            uploadedById: clientUser.id,
          },
        });
      }

      if (index < firmSeed.clients.length - 1) {
        await prisma.missingDocumentRequest.create({
          data: {
            clientId: client.id,
            title: "Fatura e muajit të kaluar",
            description: "Ju lutem ngarkoni faturën e fundit bankare.",
            dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          },
        });
      }

      const dueSoon = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
      const overdue = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);

      await prisma.payment.create({
        data: {
          clientId: client.id,
          description: "Shërbim kontabiliteti - mujor",
          amount: 80,
          dueDate: index < firmSeed.clients.length - 2 ? overdue : dueSoon,
        },
      });
    }

    console.log(`Firma "${firmSeed.firmName}" u krijua: admin ${firmSeed.adminEmail} / ${ADMIN_PASSWORD}`);
  }

  console.log("\nSeed u krye me sukses.\n");
  console.log("--- Pronari i platformës ---");
  console.log(`Owner:  ${ownerEmail} / ${ownerPassword}`);
  console.log("\n--- Studio ABC ---");
  console.log("Admin:  kontabilisti@example.com / admin123");
  console.log("Klient: abc@example.com / klient123");
  console.log("\n--- Firma Kontabël B (tenant tjetër, izoluar) ---");
  console.log("Admin:  kontabilisti-b@example.com / admin123");
  console.log("Klient: x1@example.com / klient123");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
