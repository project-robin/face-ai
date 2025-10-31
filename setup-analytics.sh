#!/bin/bash
# Quick Setup Script for Analytics & SEO

echo "🚀 FACE│SCIENT Analytics & SEO Setup"
echo "===================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${YELLOW}Step 1: Google Analytics 4${NC}"
echo "1. Visit: https://analytics.google.com/"
echo "2. Create a new GA4 property"
echo "3. Get your Measurement ID (format: G-XXXXXXXXXX)"
echo ""
read -p "Enter your Google Analytics Measurement ID: " GA_ID

if [ -z "$GA_ID" ]; then
    echo -e "${RED}No GA ID provided. Skipping...${NC}"
else
    # Replace in index.html
    sed -i "s/GA_MEASUREMENT_ID/$GA_ID/g" index.html
    echo -e "${GREEN}✓ Google Analytics ID configured${NC}"
fi

echo ""
echo -e "${YELLOW}Step 2: Microsoft Clarity${NC}"
echo "1. Visit: https://clarity.microsoft.com/"
echo "2. Sign up and add your website"
echo "3. Get your Project ID"
echo ""
read -p "Enter your Microsoft Clarity Project ID: " CLARITY_ID

if [ -z "$CLARITY_ID" ]; then
    echo -e "${RED}No Clarity ID provided. Skipping...${NC}"
else
    sed -i "s/PROJECT_ID/$CLARITY_ID/g" index.html
    echo -e "${GREEN}✓ Microsoft Clarity ID configured${NC}"
fi

echo ""
echo -e "${YELLOW}Step 3: Environment Variables${NC}"
echo "Setting up .env file..."

cat > .env << EOF
# Analytics IDs
VITE_GA_MEASUREMENT_ID=$GA_ID
VITE_CLARITY_PROJECT_ID=$CLARITY_ID
EOF

echo -e "${GREEN}✓ .env file created${NC}"

echo ""
echo -e "${YELLOW}Step 4: Vercel Environment Variables${NC}"
echo "Run these commands in your terminal:"
echo ""
echo -e "${GREEN}vercel env add VITE_GA_MEASUREMENT_ID${NC}"
echo -e "${GREEN}vercel env add VITE_CLARITY_PROJECT_ID${NC}"
echo ""

echo ""
echo -e "${YELLOW}Step 5: Build and Test${NC}"
echo "Running build..."
npm run build

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Build successful${NC}"
else
    echo -e "${RED}✗ Build failed. Check errors above.${NC}"
    exit 1
fi

echo ""
echo "🎉 Setup Complete!"
echo ""
echo "Next Steps:"
echo "1. Create an OG image (1200x630px) and save as public/og-image.jpg"
echo "2. Deploy to Vercel: git push"
echo "3. Submit your sitemap to Google Search Console"
echo "4. Test your site: https://face-ai-dev.vercel.app/"
echo ""
echo "📚 Read ANALYTICS_SEO_SETUP.md for detailed instructions"
echo ""
