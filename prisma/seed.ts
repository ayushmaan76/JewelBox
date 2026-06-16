import {
  PrismaClient,
  UserRole,
  MetalType,
  Purity,
  StockStatus,
  BillStatus,
  BillType,
  PaymentStatus,
  PaymentMethod,
  LedgerType,
  MovementType,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const GOLD_ITEMS = [
  {
    sku: 'GR-22K-RING',
    name: '22K Gold Wedding Ring',
    category: 'Rings',
    description: 'Classic 22K gold wedding band with mirror finish',
    huid: 'A1B2C3',
    grossWeight: 8.5,
    netWeight: 8.3,
    makingCharge: 2500,
    stoneCharge: 0,
    costPrice: 52000,
    sellingPrice: 58000,
    barcode: '8901234567001',
    quantity: 3,
    imageUrl: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=600&h=600&fit=crop',
  },
  {
    sku: 'GN-22K-NCK',
    name: '22K Temple Gold Necklace',
    category: 'Necklaces',
    description: 'Handcrafted temple design necklace with antique finish',
    huid: 'D4E5F6',
    grossWeight: 32.0,
    netWeight: 31.5,
    makingCharge: 8500,
    stoneCharge: 1200,
    costPrice: 210000,
    sellingPrice: 235000,
    barcode: '8901234567002',
    quantity: 2,
    imageUrl: 'https://images.unsplash.com/photo-1650453943832-dc4d8e26acd5?w=600&h=600&fit=crop',
  },
  {
    sku: 'GE-22K-JHM',
    name: '22K Gold Jhumka Earrings',
    category: 'Earrings',
    description: 'Traditional jhumka earrings with intricate filigree work',
    huid: 'G7H8I9',
    grossWeight: 12.4,
    netWeight: 12.0,
    makingCharge: 4200,
    stoneCharge: 800,
    costPrice: 78000,
    sellingPrice: 86000,
    barcode: '8901234567003',
    quantity: 4,
    imageUrl: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=600&h=600&fit=crop',
  },
  {
    sku: 'GB-22K-BNG',
    name: '22K Gold Kada Bangle',
    category: 'Bangles',
    description: 'Solid 22K gold kada bangle — ready to wear',
    huid: 'J1K2L3',
    grossWeight: 28.0,
    netWeight: 27.8,
    makingCharge: 6000,
    stoneCharge: 0,
    costPrice: 175000,
    sellingPrice: 192000,
    barcode: '8901234567004',
    quantity: 2,
    imageUrl: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=600&h=600&fit=crop',
  },
  {
    sku: 'GC-22K-CHN',
    name: '22K Gold Cuban Chain',
    category: 'Chains',
    description: 'Premium 22K Cuban link chain — 20 inches',
    huid: 'M4N5O6',
    grossWeight: 18.5,
    netWeight: 18.5,
    makingCharge: 4500,
    stoneCharge: 0,
    costPrice: 118000,
    sellingPrice: 128000,
    barcode: '8901234567005',
    quantity: 3,
    imageUrl: 'https://images.unsplash.com/photo-1573408301185-9146fe634ad0?w=600&h=600&fit=crop',
  },
  {
    sku: 'GP-22K-PND',
    name: '22K Gold Heart Pendant',
    category: 'Necklaces',
    description: 'Delicate 22K gold heart pendant — perfect gift item',
    huid: 'P7Q8R9',
    grossWeight: 3.2,
    netWeight: 3.0,
    makingCharge: 800,
    stoneCharge: 0,
    costPrice: 19500,
    sellingPrice: 21800,
    barcode: '8901234567006',
    quantity: 5,
    imageUrl: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=600&h=600&fit=crop',
  },
];

async function clearDemoData(branchId: string) {
  await prisma.payment.deleteMany({ where: { sale: { branchId } } });
  await prisma.saleItem.deleteMany({ where: { sale: { branchId } } });
  await prisma.customerLedger.deleteMany({});
  await prisma.stockMovement.deleteMany({ where: { inventory: { branchId } } });
  await prisma.sale.deleteMany({ where: { branchId } });
  await prisma.inventoryImage.deleteMany({ where: { inventory: { branchId } } });
  await prisma.inventory.deleteMany({ where: { branchId } });
}

async function main() {
  const branch = await prisma.branch.upsert({
    where: { code: 'HQ' },
    update: { name: 'JewelBox Showroom — Mumbai' },
    create: {
      name: 'JewelBox Showroom — Mumbai',
      code: 'HQ',
      city: 'Mumbai',
      state: 'Maharashtra',
      phone: '+91 9876543210',
      email: 'hq@jewelbox.app',
      address: '123 Gold Street, Zaveri Bazaar, Mumbai 400002',
    },
  });

  const adminRole = await prisma.role.upsert({
    where: { name: 'Administrator' },
    update: {},
    create: { name: 'Administrator', description: 'Full system access', isSystem: true },
  });

  const permissions = [
    { resource: 'inventory', action: 'read' },
    { resource: 'inventory', action: 'write' },
    { resource: 'sales', action: 'read' },
    { resource: 'sales', action: 'write' },
    { resource: 'purchases', action: 'read' },
    { resource: 'purchases', action: 'write' },
    { resource: 'reports', action: 'read' },
    { resource: 'settings', action: 'write' },
    { resource: 'users', action: 'write' },
  ];

  for (const p of permissions) {
    const perm = await prisma.permission.upsert({
      where: { resource_action: { resource: p.resource, action: p.action } },
      update: {},
      create: p,
    });
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: adminRole.id, permissionId: perm.id } },
      update: {},
      create: { roleId: adminRole.id, permissionId: perm.id },
    });
  }

  const passwordHash = await bcrypt.hash('admin123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@jewelbox.app' },
    update: {},
    create: {
      email: 'admin@jewelbox.app',
      passwordHash,
      firstName: 'System',
      lastName: 'Admin',
      role: UserRole.SUPER_ADMIN,
      roleId: adminRole.id,
      branchId: branch.id,
    },
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  await prisma.goldRate.upsert({
    where: { branchId_date: { branchId: branch.id, date: today } },
    update: { gold22k: 6600, gold24k: 7200, gold18k: 5400, silver: 85, platinum: 3200 },
    create: {
      branchId: branch.id,
      date: today,
      gold24k: 7200,
      gold22k: 6600,
      gold18k: 5400,
      silver: 85,
      platinum: 3200,
    },
  });

  const categories = ['Rings', 'Chains', 'Bangles', 'Necklaces', 'Earrings', 'Bracelets'];
  const categoryMap: Record<string, string> = {};
  for (const name of categories) {
    const cat = await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    categoryMap[name] = cat.id;
  }

  await clearDemoData(branch.id);

  const inventoryIds: Record<string, string> = {};
  for (const item of GOLD_ITEMS) {
    const inv = await prisma.inventory.create({
      data: {
        branchId: branch.id,
        categoryId: categoryMap[item.category],
        sku: item.sku,
        name: item.name,
        description: item.description,
        metalType: MetalType.GOLD,
        purity: Purity.K22,
        grossWeight: item.grossWeight,
        netWeight: item.netWeight,
        makingCharge: item.makingCharge,
        stoneCharge: item.stoneCharge,
        costPrice: item.costPrice,
        sellingPrice: item.sellingPrice,
        barcode: item.barcode,
        qrCode: `QR-${item.barcode}`,
        huid: item.huid,
        quantity: item.quantity,
        stockStatus: item.quantity <= 2 ? StockStatus.LOW_STOCK : StockStatus.IN_STOCK,
        hsnCode: '7113',
        images: { create: { url: item.imageUrl, isPrimary: true, sortOrder: 0 } },
      },
    });
    inventoryIds[item.sku] = inv.id;
  }

  const priya = await prisma.customer.upsert({
    where: { code: 'CUST-001' },
    update: {
      firstName: 'Priya',
      lastName: 'Sharma',
      phone: '9876500001',
      email: 'priya.sharma@gmail.com',
      address: '14 Hill Road, Bandra West',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400050',
      loyaltyPoints: 320,
      creditBalance: 500,
    },
    create: {
      code: 'CUST-001',
      firstName: 'Priya',
      lastName: 'Sharma',
      phone: '9876500001',
      email: 'priya.sharma@gmail.com',
      address: '14 Hill Road, Bandra West',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400050',
      loyaltyPoints: 320,
      creditBalance: 500,
    },
  });

  const amit = await prisma.customer.upsert({
    where: { code: 'CUST-002' },
    update: {},
    create: {
      code: 'CUST-002',
      firstName: 'Amit',
      lastName: 'Patel',
      phone: '9876500002',
      email: 'amit.patel@gmail.com',
      address: '22 CG Road, Navrangpura',
      city: 'Ahmedabad',
      state: 'Gujarat',
      pincode: '380009',
      loyaltyPoints: 150,
    },
  });

  await prisma.customer.upsert({
    where: { code: 'CUST-003' },
    update: {},
    create: {
      code: 'CUST-003',
      firstName: 'Rajesh',
      lastName: 'Kumar',
      phone: '9876500003',
      email: 'rajesh.k@gmail.com',
      city: 'Delhi',
      state: 'Delhi',
      loyaltyPoints: 80,
    },
  });

  await prisma.supplier.upsert({
    where: { code: 'SUP-001' },
    update: {},
    create: {
      code: 'SUP-001',
      name: 'Shree Gold Suppliers',
      phone: '9876600001',
      city: 'Mumbai',
      gstin: '27AAAAA0000A1Z5',
    },
  });

  await prisma.setting.upsert({
    where: { branchId_key: { branchId: branch.id, key: 'company' } },
    update: {
      value: {
        name: 'JewelBox Jewellers',
        tagline: 'Crafting Trust Since 1998',
        gstin: '27AAAAA0000A1Z5',
        address: '123 Gold Street, Zaveri Bazaar, Mumbai 400002',
        phone: '+91 9876543210',
        email: 'info@jewelbox.app',
        gstRate: 3,
      },
    },
    create: {
      branchId: branch.id,
      key: 'company',
      value: {
        name: 'JewelBox Jewellers',
        tagline: 'Crafting Trust Since 1998',
        gstin: '27AAAAA0000A1Z5',
        address: '123 Gold Street, Zaveri Bazaar, Mumbai 400002',
        phone: '+91 9876543210',
        email: 'info@jewelbox.app',
        gstRate: 3,
      },
    },
  });

  // Historical sales for chart (last 6 days)
  const chartSales = [
    { daysAgo: 6, amount: 45000, customerId: amit.id },
    { daysAgo: 5, amount: 86000, customerId: null },
    { daysAgo: 4, amount: 128000, customerId: amit.id },
    { daysAgo: 3, amount: 58000, customerId: null },
    { daysAgo: 2, amount: 192000, customerId: amit.id },
    { daysAgo: 1, amount: 235000, customerId: null },
  ];

  let invSeq = 1;
  for (const s of chartSales) {
    const saleDate = new Date();
    saleDate.setDate(saleDate.getDate() - s.daysAgo);
    saleDate.setHours(11, 30, 0, 0);
    const invNum = `INV-2026-${String(invSeq++).padStart(5, '0')}`;
    await prisma.sale.create({
      data: {
        branchId: branch.id,
        customerId: s.customerId,
        invoiceNumber: invNum,
        billType: BillType.INVOICE,
        status: BillStatus.COMPLETED,
        saleDate,
        subtotal: s.amount * 0.97,
        gstAmount: s.amount * 0.03,
        totalAmount: s.amount,
        paidAmount: s.amount,
        profit: s.amount * 0.12,
        paymentStatus: PaymentStatus.PAID,
        createdById: admin.id,
        items: {
          create: {
            description: 'Gold Jewellery Item',
            metalType: MetalType.GOLD,
            purity: Purity.K22,
            grossWeight: 10,
            netWeight: 9.5,
            rate: 6600,
            makingCharge: 2000,
            gstRate: 3,
            gstAmount: s.amount * 0.03,
            quantity: 1,
            amount: s.amount,
            profit: s.amount * 0.12,
          },
        },
        payments: {
          create: { method: PaymentMethod.CASH, amount: s.amount, reference: 'Cash payment' },
        },
      },
    });
  }

  // Today's partial payment demo: total ₹1,500 — paid ₹1,000 cash, ₹500 pending
  const partialSale = await prisma.sale.create({
    data: {
      branchId: branch.id,
      customerId: priya.id,
      invoiceNumber: `INV-2026-${String(invSeq++).padStart(5, '0')}`,
      billType: BillType.INVOICE,
      status: BillStatus.COMPLETED,
      saleDate: new Date(),
      subtotal: 1456.31,
      gstAmount: 43.69,
      totalAmount: 1500,
      paidAmount: 1000,
      profit: 200,
      paymentStatus: PaymentStatus.PARTIAL,
      notes: 'Customer will pay balance on next visit',
      createdById: admin.id,
      items: {
        create: {
          inventoryId: inventoryIds['GP-22K-PND'],
          description: '22K Gold Heart Pendant',
          metalType: MetalType.GOLD,
          purity: Purity.K22,
          grossWeight: 3.2,
          netWeight: 3.0,
          rate: 6600,
          makingCharge: 800,
          gstRate: 3,
          gstAmount: 43.69,
          quantity: 1,
          costPrice: 19500,
          amount: 1500,
          profit: 200,
        },
      },
      payments: {
        create: { method: PaymentMethod.CASH, amount: 1000, reference: 'Partial cash payment' },
      },
    },
  });

  await prisma.inventory.update({
    where: { id: inventoryIds['GP-22K-PND'] },
    data: { quantity: 4, stockStatus: StockStatus.IN_STOCK },
  });

  await prisma.stockMovement.create({
    data: {
      inventoryId: inventoryIds['GP-22K-PND'],
      type: MovementType.SALE,
      quantity: 1,
      reference: partialSale.invoiceNumber,
    },
  });

  await prisma.customerLedger.create({
    data: {
      customerId: priya.id,
      type: LedgerType.DEBIT,
      amount: 500,
      balance: 500,
      reference: partialSale.invoiceNumber,
      description: `Balance due on ${partialSale.invoiceNumber}`,
      saleId: partialSale.id,
    },
  });

  console.log('✅ Demo seed completed!');
  console.log('   • 6 gold items with photos');
  console.log('   • 7 demo bills (6 days chart + 1 partial payment today)');
  console.log('   • Priya Sharma owes ₹500 on today\'s bill');
  console.log('Login: admin@jewelbox.app / admin123');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
