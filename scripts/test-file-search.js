/**
 * File Search Test Script
 * 
 * PURPOSE: Validate File Search integration is working correctly
 * USAGE: node scripts/test-file-search.js
 * 
 * TESTS:
 * 1. Connection to Gemini API
 * 2. File Search Store access
 * 3. Query with citations
 * 4. Response quality check
 */

import { queryWithFileSearch, listFilesInStore } from '../shared/gemini/geminiFileSearchClient.js';
import 'dotenv/config';

const TEST_QUERIES = [
  {
    name: 'Hairstyle for oval face',
    prompt: 'What hairstyles work best for an oval face shape? Provide specific recommendations with citations.',
    expected: ['oval', 'face shape', 'hairstyle']
  },
  {
    name: 'Color theory for warm undertones',
    prompt: 'What colors should someone with warm undertones wear? Include specific color examples.',
    expected: ['warm', 'undertone', 'color']
  },
  {
    name: 'Grooming basics',
    prompt: 'What are the essential grooming practices for men? List top 3 with explanations.',
    expected: ['grooming', 'skin', 'care']
  }
];

/**
 * Validate environment
 */
function validateEnvironment() {
  console.log('\n🔍 Validating environment...\n');
  
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey) {
    console.error('❌ GEMINI_API_KEY not found');
    process.exit(1);
  }
  console.log('✅ API key found');
  
  const storeName = process.env.STYLE_GUIDES_STORE_NAME;
  if (!storeName) {
    console.error('❌ STYLE_GUIDES_STORE_NAME not found in environment');
    console.error('   Run: node scripts/upload-style-guides.js first');
    process.exit(1);
  }
  console.log('✅ Store name found:', storeName);
  
  return storeName;
}

/**
 * Test File Search Store access
 */
async function testStoreAccess(storeName) {
  console.log('\n📦 Test 1: File Search Store Access\n');
  
  try {
    const files = await listFilesInStore(storeName);
    
    console.log(`✅ Store accessible: ${files.length} files found`);
    
    if (files.length === 0) {
      console.warn('⚠️  Store is empty. Upload guides first:');
      console.warn('   node scripts/upload-style-guides.js');
      return false;
    }
    
    console.log('\n📄 Files in store:');
    files.forEach((file, index) => {
      console.log(`   ${index + 1}. ${file.displayName || file.name}`);
    });
    
    return true;
  } catch (error) {
    console.error('❌ Store access failed:', error.message);
    return false;
  }
}

/**
 * Test query with File Search
 */
async function testQuery(storeName, queryData) {
  console.log(`\n🔍 Testing: ${queryData.name}`);
  console.log(`   Query: "${queryData.prompt}"`);
  
  try {
    const startTime = Date.now();
    
    const result = await queryWithFileSearch({
      prompt: queryData.prompt,
      storeName: storeName
    });
    
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    
    // Check response quality
    const hasText = result.text && result.text.length > 50;
    const hasCitations = result.citations && result.citations.length > 0;
    const hasExpectedTerms = queryData.expected.some(term => 
      result.text.toLowerCase().includes(term.toLowerCase())
    );
    
    console.log(`\n   Response (${duration}s):`);
    console.log(`   ${result.text.substring(0, 200)}...`);
    
    console.log(`\n   Quality Checks:`);
    console.log(`   ${hasText ? '✅' : '❌'} Text length: ${result.text.length} chars`);
    console.log(`   ${hasCitations ? '✅' : '❌'} Citations: ${result.citations.length}`);
    console.log(`   ${hasExpectedTerms ? '✅' : '❌'} Contains expected terms`);
    
    if (hasCitations) {
      console.log(`\n   📚 Citations:`);
      result.citations.slice(0, 3).forEach((citation, index) => {
        console.log(`   ${index + 1}. ${citation.source || 'Unknown source'}`);
        if (citation.excerpt) {
          console.log(`      "${citation.excerpt.substring(0, 80)}..."`);
        }
      });
    }
    
    return hasText && hasCitations && hasExpectedTerms;
    
  } catch (error) {
    console.error(`   ❌ Query failed: ${error.message}`);
    return false;
  }
}

/**
 * Main test execution
 */
async function main() {
  console.log('');
  console.log('═'.repeat(60));
  console.log('🧪 FILE SEARCH INTEGRATION TEST');
  console.log('═'.repeat(60));
  
  const storeName = validateEnvironment();
  
  // Test 1: Store access
  const storeOk = await testStoreAccess(storeName);
  if (!storeOk) {
    console.log('\n❌ Test suite aborted - store not ready');
    process.exit(1);
  }
  
  // Test 2-4: Query tests
  console.log('\n' + '═'.repeat(60));
  console.log('🔍 Test 2-4: Query Tests');
  console.log('═'.repeat(60));
  
  const results = [];
  
  for (const query of TEST_QUERIES) {
    const success = await testQuery(storeName, query);
    results.push({ name: query.name, success });
    
    // Wait between queries to avoid rate limits
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  
  // Summary
  console.log('\n' + '═'.repeat(60));
  console.log('📊 TEST SUMMARY');
  console.log('═'.repeat(60));
  
  const passedTests = results.filter(r => r.success).length;
  const totalTests = results.length + 1; // +1 for store access
  
  console.log(`\nPassed: ${passedTests + (storeOk ? 1 : 0)}/${totalTests}`);
  console.log('\nDetailed results:');
  console.log(`   ${storeOk ? '✅' : '❌'} Store Access`);
  results.forEach(result => {
    console.log(`   ${result.success ? '✅' : '❌'} ${result.name}`);
  });
  
  if (passedTests === results.length && storeOk) {
    console.log('\n🎉 ALL TESTS PASSED!');
    console.log('\n✅ File Search is working correctly.');
    console.log('✅ Ready to integrate into your application.');
    console.log('\n📝 Next Steps:');
    console.log('1. Deploy api/style-recommendations.js');
    console.log('2. Create frontend service (Phase 2)');
    console.log('3. Test with real user images');
  } else {
    console.log('\n⚠️  SOME TESTS FAILED');
    console.log('\nTroubleshooting:');
    console.log('- Check style guides are uploaded');
    console.log('- Verify guides contain relevant information');
    console.log('- Check Gemini API quota');
    console.log('- Review error messages above');
  }
  
  console.log('\n' + '═'.repeat(60));
  console.log('');
}

// Run tests
main().catch(error => {
  console.error('\n💥 Test suite crashed:', error);
  process.exit(1);
});
