#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

/**
 * Test script for Virtual Try-On Chrome Extension
 */
class ExtensionTester {
  constructor() {
    this.projectRoot = path.resolve(__dirname, '..');
    this.testResults = {
      unit: { passed: 0, failed: 0, total: 0 },
      integration: { passed: 0, failed: 0, total: 0 },
      e2e: { passed: 0, failed: 0, total: 0 }
    };
  }

  /**
   * Run all tests
   */
  async runTests() {
    console.log('🧪 Starting Virtual Try-On Extension tests...\n');

    try {
      // Run unit tests
      await this.runUnitTests();
      
      // Run integration tests
      await this.runIntegrationTests();
      
      // Run end-to-end tests
      await this.runE2ETests();
      
      // Generate test report
      await this.generateTestReport();
      
      console.log('\n✅ All tests completed!');
      
    } catch (error) {
      console.error('\n❌ Test execution failed:', error.message);
      process.exit(1);
    }
  }

  /**
   * Run unit tests
   */
  async runUnitTests() {
    console.log('🔬 Running unit tests...');
    
    try {
      // Run Jest unit tests
      const output = execSync('npm test -- --testPathPattern=unit', {
        encoding: 'utf8',
        cwd: this.projectRoot
      });
      
      console.log(output);
      this.parseTestResults(output, 'unit');
      
    } catch (error) {
      console.error('Unit tests failed:', error.message);
      this.parseTestResults(error.stdout || '', 'unit');
    }
  }

  /**
   * Run integration tests
   */
  async runIntegrationTests() {
    console.log('🔗 Running integration tests...');
    
    try {
      // Run Jest integration tests
      const output = execSync('npm test -- --testPathPattern=integration', {
        encoding: 'utf8',
        cwd: this.projectRoot
      });
      
      console.log(output);
      this.parseTestResults(output, 'integration');
      
    } catch (error) {
      console.error('Integration tests failed:', error.message);
      this.parseTestResults(error.stdout || '', 'integration');
    }
  }

  /**
   * Run end-to-end tests
   */
  async runE2ETests() {
    console.log('🌐 Running end-to-end tests...');
    
    try {
      // Check if extension is built
      const buildDir = path.join(this.projectRoot, 'build');
      if (!fs.existsSync(buildDir)) {
        console.log('  📦 Building extension for E2E tests...');
        execSync('node scripts/build.js', { cwd: this.projectRoot });
      }
      
      // Run Playwright or Puppeteer E2E tests
      const output = execSync('npm test -- --testPathPattern=e2e', {
        encoding: 'utf8',
        cwd: this.projectRoot
      });
      
      console.log(output);
      this.parseTestResults(output, 'e2e');
      
    } catch (error) {
      console.error('E2E tests failed:', error.message);
      this.parseTestResults(error.stdout || '', 'e2e');
    }
  }

  /**
   * Parse test results from Jest output
   */
  parseTestResults(output, testType) {
    const lines = output.split('\n');
    
    for (const line of lines) {
      // Look for Jest summary line
      if (line.includes('Tests:') || line.includes('Test Suites:')) {
        const matches = line.match(/(\d+) passed, (\d+) failed/);
        if (matches) {
          this.testResults[testType].passed = parseInt(matches[1]);
          this.testResults[testType].failed = parseInt(matches[2]);
          this.testResults[testType].total = this.testResults[testType].passed + this.testResults[testType].failed;
        }
      }
    }
  }

  /**
   * Generate test report
   */
  async generateTestReport() {
    console.log('\n📊 Generating test report...');
    
    const totalPassed = Object.values(this.testResults).reduce((sum, result) => sum + result.passed, 0);
    const totalFailed = Object.values(this.testResults).reduce((sum, result) => sum + result.failed, 0);
    const totalTests = totalPassed + totalFailed;
    
    const report = {
      timestamp: new Date().toISOString(),
      summary: {
        total: totalTests,
        passed: totalPassed,
        failed: totalFailed,
        successRate: totalTests > 0 ? ((totalPassed / totalTests) * 100).toFixed(2) : 0
      },
      details: this.testResults,
      coverage: await this.getCoverageReport()
    };
    
    // Write report to file
    const reportPath = path.join(this.projectRoot, 'test-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    
    // Display summary
    console.log('\n📋 Test Summary:');
    console.log(`  Total Tests: ${totalTests}`);
    console.log(`  Passed: ${totalPassed}`);
    console.log(`  Failed: ${totalFailed}`);
    console.log(`  Success Rate: ${report.summary.successRate}%`);
    
    if (report.coverage) {
      console.log(`  Coverage: ${report.coverage.lines}%`);
    }
    
    console.log(`\n📄 Detailed report: ${reportPath}`);
  }

  /**
   * Get coverage report
   */
  async getCoverageReport() {
    try {
      const coveragePath = path.join(this.projectRoot, 'coverage', 'coverage-summary.json');
      
      if (fs.existsSync(coveragePath)) {
        const coverage = JSON.parse(fs.readFileSync(coveragePath, 'utf8'));
        return {
          lines: coverage.total.lines.pct,
          functions: coverage.total.functions.pct,
          branches: coverage.total.branches.pct,
          statements: coverage.total.statements.pct
        };
      }
    } catch (error) {
      console.warn('Could not generate coverage report:', error.message);
    }
    
    return null;
  }

  /**
   * Run specific test type
   */
  async runTestType(type) {
    switch (type) {
      case 'unit':
        await this.runUnitTests();
        break;
      case 'integration':
        await this.runIntegrationTests();
        break;
      case 'e2e':
        await this.runE2ETests();
        break;
      default:
        throw new Error(`Unknown test type: ${type}`);
    }
  }

  /**
   * Watch mode for development
   */
  async watchTests() {
    console.log('👀 Starting test watch mode...');
    
    try {
      execSync('npm test -- --watch', {
        stdio: 'inherit',
        cwd: this.projectRoot
      });
    } catch (error) {
      console.error('Watch mode failed:', error.message);
    }
  }

  /**
   * Run tests with coverage
   */
  async runTestsWithCoverage() {
    console.log('📈 Running tests with coverage...');
    
    try {
      execSync('npm test -- --coverage', {
        stdio: 'inherit',
        cwd: this.projectRoot
      });
    } catch (error) {
      console.error('Coverage tests failed:', error.message);
    }
  }
}

// Command line interface
if (require.main === module) {
  const args = process.argv.slice(2);
  const tester = new ExtensionTester();
  
  if (args.includes('--watch')) {
    tester.watchTests();
  } else if (args.includes('--coverage')) {
    tester.runTestsWithCoverage();
  } else if (args.length > 0) {
    const testType = args[0];
    tester.runTestType(testType);
  } else {
    tester.runTests().catch(error => {
      console.error('Test execution failed:', error);
      process.exit(1);
    });
  }
}

module.exports = ExtensionTester;