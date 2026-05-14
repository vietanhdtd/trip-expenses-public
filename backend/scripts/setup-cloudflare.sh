#!/bin/bash

echo "🚀 Trip Budget API - Cloudflare Setup Script"
echo "============================================="
echo ""

# Check if wrangler is installed
if ! command -v wrangler &> /dev/null; then
    echo "❌ Wrangler CLI not found. Please install it first:"
    echo "   npm install -g wrangler"
    exit 1
fi

echo "✅ Wrangler CLI found"
echo ""

# Login to Cloudflare
echo "📝 Please login to Cloudflare..."
wrangler login

echo ""
echo "Creating Cloudflare resources..."
echo ""

# Create D1 Database
echo "1️⃣  Creating D1 database..."
DB_OUTPUT=$(wrangler d1 create trip-budget-db)
echo "$DB_OUTPUT"
echo ""

# Extract database ID from output
DATABASE_ID=$(echo "$DB_OUTPUT" | grep "database_id" | sed 's/.*database_id = "\(.*\)"/\1/')

if [ -z "$DATABASE_ID" ]; then
    echo "⚠️  Could not extract database ID. Please check the output above."
    echo "   You may need to manually update wrangler.toml"
else
    echo "✅ Database ID: $DATABASE_ID"
fi

echo ""

# Create R2 Bucket
echo "2️⃣  Creating R2 bucket..."
wrangler r2 bucket create trip-budget-files
echo ""

echo "✅ Cloudflare resources created!"
echo ""
echo "📝 Next steps:"
echo "   1. Update wrangler.toml with your account_id and database_id"
echo "   2. Uncomment the D1 and R2 bindings in wrangler.toml"
echo "   3. Run 'npm run dev' to start development"
echo ""
echo "Database ID: $DATABASE_ID"
echo ""
