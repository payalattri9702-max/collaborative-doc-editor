import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const alice = await prisma.user.upsert({
    where: { email: "alice@example.com" },
    update: { name: "Alice" },
    create: {
      email: "alice@example.com",
      name: "Alice",
      avatar: "A",
    },
  });

  const bob = await prisma.user.upsert({
    where: { email: "bob@example.com" },
    update: { name: "Bob" },
    create: {
      email: "bob@example.com",
      name: "Bob",
      avatar: "B",
    },
  });

  const charlie = await prisma.user.upsert({
    where: { email: "charlie@example.com" },
    update: { name: "Charlie" },
    create: {
      email: "charlie@example.com",
      name: "Charlie",
      avatar: "C",
    },
  });

  const welcome = await prisma.document.upsert({
    where: { id: "seed-alice-welcome" },
    update: {},
    create: {
      id: "seed-alice-welcome",
      title: "Welcome to Ajaia Docs",
      content:
        "<h1>Welcome</h1><p>This is a sample document owned by <strong>Alice</strong>. Try sharing it with Bob or Charlie.</p>",
      ownerId: alice.id,
    },
  });

  const shared = await prisma.document.upsert({
    where: { id: "seed-bob-shared" },
    update: {},
    create: {
      id: "seed-bob-shared",
      title: "Shared Project Notes",
      content:
        "<h2>Project Notes</h2><p>Owned by Bob. Alice has editor access; Charlie has viewer access.</p><ul><li>Outline goals</li><li>Assign owners</li></ul>",
      ownerId: bob.id,
      shares: {
        create: [
          { userId: alice.id, role: "editor" },
          { userId: charlie.id, role: "viewer" },
        ],
      },
    },
  });

  console.log("Seeded users:", {
    alice: alice.email,
    bob: bob.email,
    charlie: charlie.email,
  });
  console.log("Seeded documents:", {
    welcome: welcome.title,
    shared: shared.title,
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
