$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$projectDir = "C:\Users\mruty\.gemini\antigravity\scratch\phase4-testing-qa"
$buildDir = Join-Path $env:TEMP "phase4_docx_build"
$outputDocx = Join-Path $projectDir "Internship_Phase4_Testing_QA_Report.docx"

if (Test-Path $buildDir) { Remove-Item -Recurse -Force $buildDir }
if (Test-Path $outputDocx) { Remove-Item -Force $outputDocx }

New-Item -ItemType Directory -Path "$buildDir\_rels" -Force | Out-Null
New-Item -ItemType Directory -Path "$buildDir\word\_rels" -Force | Out-Null

function Escape-Xml([string]$text) {
  return [System.Security.SecurityElement]::Escape($text)
}

function Add-Para([System.Text.StringBuilder]$sb, [string]$text, [hashtable]$opts = @{}) {
  $align = if ($opts.ContainsKey("align")) { "<w:jc w:val=`"$($opts.align)`"/>" } else { "" }
  $spaceBefore = if ($opts.ContainsKey("before")) { $opts.before } else { "80" }
  $spaceAfter = if ($opts.ContainsKey("after")) { $opts.after } else { "120" }
  $bold = if ($opts.bold) { "<w:b/>" } else { "" }
  $italic = if ($opts.italic) { "<w:i/>" } else { "" }
  $size = if ($opts.ContainsKey("size")) { $opts.size } else { "22" }
  $color = if ($opts.ContainsKey("color")) { "<w:color w:val=`"$($opts.color)`"/>" } else { "<w:color w:val=`"1F2937`"/>" }
  $safe = Escape-Xml $text
  $null = $sb.AppendLine("<w:p><w:pPr>$align<w:spacing w:before=`"$spaceBefore`" w:after=`"$spaceAfter`" w:line=`"276`" w:lineRule=`"auto`"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii=`"Calibri`" w:hAnsi=`"Calibri`"/>$bold$italic<w:sz w:val=`"$size`"/><w:szCs w:val=`"$size`"/>$color</w:rPr><w:t xml:space=`"preserve`">$safe</w:t></w:r></w:p>")
}

function Add-Heading1([System.Text.StringBuilder]$sb, [string]$text) {
  Add-Para $sb $text @{ bold = $true; size = "30"; color = "1A365D"; before = "260"; after = "100" }
}

function Add-Heading2([System.Text.StringBuilder]$sb, [string]$text) {
  Add-Para $sb $text @{ bold = $true; size = "24"; color = "2B6CB0"; before = "180"; after = "80" }
}

function Add-Bullet([System.Text.StringBuilder]$sb, [string]$lead, [string]$body) {
  $safeLead = Escape-Xml $lead
  $safeBody = Escape-Xml $body
  $null = $sb.AppendLine("<w:p><w:pPr><w:ind w:left=`"360`" w:hanging=`"180`"/><w:spacing w:before=`"40`" w:after=`"80`" w:line=`"264`" w:lineRule=`"auto`"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii=`"Calibri`" w:hAnsi=`"Calibri`"/><w:b/><w:sz w:val=`"22`"/><w:color w:val=`"111827`"/></w:rPr><w:t xml:space=`"preserve`">• $safeLead</w:t></w:r><w:r><w:rPr><w:rFonts w:ascii=`"Calibri`" w:hAnsi=`"Calibri`"/><w:sz w:val=`"22`"/><w:color w:val=`"1F2937`"/></w:rPr><w:t xml:space=`"preserve`">$safeBody</w:t></w:r></w:p>")
}

function Add-PageBreak([System.Text.StringBuilder]$sb) {
  $null = $sb.AppendLine("<w:p><w:r><w:br w:type=`"page`"/></w:r></w:p>")
}

function Add-Table([System.Text.StringBuilder]$sb, [string[]]$headers, [object[]]$rows, [int[]]$colWidths) {
  $null = $sb.AppendLine('<w:tbl><w:tblPr><w:tblW w:w="9360" w:type="dxa"/><w:tblBorders><w:top w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/><w:left w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/><w:bottom w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/><w:right w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/></w:tblBorders></w:tblPr>')
  $null = $sb.Append('<w:tblGrid>')
  foreach ($w in $colWidths) { $null = $sb.Append("<w:gridCol w:w=`"$w`"/>") }
  $null = $sb.AppendLine('</w:tblGrid>')

  # Header row
  $null = $sb.Append('<w:tr>')
  for ($i = 0; $i -lt $headers.Length; $i++) {
    $safe = Escape-Xml $headers[$i]
    $w = $colWidths[$i]
    $null = $sb.Append("<w:tc><w:tcPr><w:tcW w:w=`"$w`" w:type=`"dxa`"/><w:shd w:val=`"clear`" w:color=`"auto`" w:fill=`"1A365D`"/><w:tcMar><w:top w:w=`"100`" w:type=`"dxa`"/><w:bottom w:w=`"100`" w:type=`"dxa`"/><w:left w:w=`"120`" w:type=`"dxa`"/><w:right w:w=`"120`" w:type=`"dxa`"/></w:tcMar></w:tcPr><w:p><w:pPr><w:spacing w:before=`"0`" w:after=`"0`"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii=`"Calibri`" w:hAnsi=`"Calibri`"/><w:b/><w:sz w:val=`"20`"/><w:color w:val=`"FFFFFF`"/></w:rPr><w:t xml:space=`"preserve`">$safe</w:t></w:r></w:p></w:tc>")
  }
  $null = $sb.AppendLine('</w:tr>')

  # Data rows
  for ($r = 0; $r -lt $rows.Length; $r++) {
    $fill = if ($r % 2 -eq 1) { "F8FAFC" } else { "FFFFFF" }
    $row = $rows[$r]
    $null = $sb.Append('<w:tr>')
    for ($c = 0; $c -lt $row.Length; $c++) {
      $safe = Escape-Xml $row[$c]
      $w = $colWidths[$c]
      $null = $sb.Append("<w:tc><w:tcPr><w:tcW w:w=`"$w`" w:type=`"dxa`"/><w:shd w:val=`"clear`" w:color=`"auto`" w:fill=`"$fill`"/><w:tcMar><w:top w:w=`"80`" w:type=`"dxa`"/><w:bottom w:w=`"80`" w:type=`"dxa`"/><w:left w:w=`"120`" w:type=`"dxa`"/><w:right w:w=`"120`" w:type=`"dxa`"/></w:tcMar></w:tcPr><w:p><w:pPr><w:spacing w:before=`"0`" w:after=`"0`"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii=`"Calibri`" w:hAnsi=`"Calibri`"/><w:sz w:val=`"20`"/><w:color w:val=`"1F2937`"/></w:rPr><w:t xml:space=`"preserve`">$safe</w:t></w:r></w:p></w:tc>")
    }
    $null = $sb.AppendLine('</w:tr>')
  }
  $null = $sb.AppendLine('</w:tbl><w:p><w:pPr><w:spacing w:before="0" w:after="80"/></w:pPr></w:p>')
}

$body = New-Object System.Text.StringBuilder

# ==================== COVER PAGE ====================
Add-Para $body " " @{ before = "480"; after = "240" }
Add-Para $body "INTERNSHIP PROJECT REPORT" @{ align = "center"; bold = $true; size = "52"; color = "1A365D"; before = "200"; after = "100" }
Add-Para $body "Phase 4: Testing and Quality Assurance" @{ align = "center"; bold = $true; size = "34"; color = "2B6CB0"; before = "40"; after = "80" }
Add-Para $body "OrderFlow QA — End-to-End Verification, Reliability Engineering & CI/CD Pipeline" @{ align = "center"; italic = $true; size = "24"; color = "4A5568"; before = "0"; after = "400" }

Add-Table $body @("Project Metadata", "Details") @(
  @("Project Title", "OrderFlow QA — Phase 4 Testing & Quality Assurance"),
  @("Intern Name", "Mrutyunjaya Mohapatra"),
  @("Email Address", "mrutyunjayamohapatra840@gmail.com"),
  @("GitHub Repository", "https://github.com/Pintu87637/phase4-testing-qa"),
  @("Runtime & Tooling", "Node.js v24.11.0 (node:test, node:assert/strict, node:http, node:perf_hooks)"),
  @("CI/CD Platform", "GitHub Actions (.github/workflows/ci.yml)"),
  @("Date", "December 1, 2026")
) @(2800, 6560)

Add-Para $body "Submitted as part of Phase 4 Software Engineering & Quality Assurance deliverables, demonstrating unit testing, integration testing, edge-case hardening, system testing, user acceptance testing (UAT), debugging, performance optimization, peer code review, and GitHub CI automation." @{ align = "center"; size = "21"; color = "4A5568"; before = "360"; after = "200" }

Add-PageBreak $body

# ==================== SECTION 1 ====================
Add-Heading1 $body "1. Executive Summary & Objective"
Add-Para $body "Quality and reliability are critical distinctions between code that merely runs on happy-path inputs and software that is production-ready. Phase 4 focuses on systematic quality engineering across the full software development lifecycle. To put all 12 Phase 4 objectives into practice, the OrderFlow QA backend service was built and verified with zero external dependencies using Node.js v24's built-in test runner, HTTP server, and performance hooks."
Add-Para $body "Across 7 automated test suites and 28 test cases, the system achieved a 100% pass rate (28 passed, 0 failed) with 92.46% overall line coverage, 84.48% branch coverage, and 89.19% function coverage. Furthermore, automated system testing uncovered a real HTTP socket termination defect (DEF-001) on oversized payloads, which was diagnosed, fixed, and regression-tested."

# ==================== SECTION 2 ====================
Add-Heading1 $body "2. Phase 4 Objectives & Implementation Mapping"
Add-Table $body @("Objective", "QA Principle", "Concrete Implementation in Repository") @(
  @("1 & 2", "Quality & Robustness", "Modular separation across errors, pricing, inventory, order service, and HTTP transport"),
  @("3", "Testing Methodologies", "6 testing layers: Unit, Edge-Case, Integration, System, UAT, and Performance"),
  @("4", "Unit Testing (Isolation)", "tests/unit/pricing.test.js & tests/unit/inventory.test.js with exact boundary assertions"),
  @("5", "Integration Testing", "tests/integration/orderService.test.js verifying module contracts & payment rollbacks"),
  @("6", "Edge Cases & Errors", "tests/edge-cases/validationAndErrors.test.js covering NaN, negative values & double-cancels"),
  @("7", "Debugging Techniques", "Diagnosed & fixed DEF-001 (HTTP 413 socket drop); X-Request-Id tracing & --inspect-brk"),
  @("8", "Performance Optimization", "O(1) Map indexes in InventoryStore; SLA tests (26.41 ms / 10k lookups, 37.69 ms / 1k orders)"),
  @("9 & 10", "Peer Code Review", "docs/CODE_REVIEW_CHECKLIST.md & .github/PULL_REQUEST_TEMPLATE.md quality gates"),
  @("11", "Test Documentation", "docs/TEST_PLAN_AND_RESULTS.md, docs/INTERNSHIP_REPORT.md & this DOCX report"),
  @("12", "Production Readiness", "Automated GitHub Actions CI (.github/workflows/ci.yml) running on every push and PR")
) @(1300, 2500, 5560)

# ==================== SECTION 3 ====================
Add-Heading1 $body "3. System Architecture & Design for Testability (src/)"
Add-Para $body "Clean architecture enables deterministic, fast, isolated testing. The application is structured into five focused ES modules:"
Add-Bullet $body "src/errors.js — " "Typed domain/HTTP error hierarchy (ValidationError 400, NotFoundError 404, ConflictError 409, PayloadTooLargeError 413, PaymentError 502) for predictable exception mapping."
Add-Bullet $body "src/pricing.js — " "Pure integer-cent calculation engine (roundCents, calculateLineTotalCents, getTieredDiscountPercent, calculatePromoDiscountCents, calculateOrderTotals) avoiding IEEE-754 floating-point drift."
Add-Bullet $body "src/inventory.js — " "InventoryStore maintaining dual O(1) Map indexes (_bySku, _byCategory), returning defensive copies on reads, and executing two-phase all-or-nothing stock reservations."
Add-Bullet $body "src/orderService.js — " "OrderService accepting injected paymentGateway and clock dependencies, performing compensating inventory release if promo validation or payment capture fails."
Add-Bullet $body "src/server.js — " "Native node:http REST API exposing GET /health, GET /products, GET /products/:sku, POST /orders, GET /orders, GET /orders/:id, and POST /orders/:id/cancel with 64 KB MAX_BODY_BYTES limit."

# ==================== SECTION 4 ====================
Add-Heading1 $body "4. Testing Pyramid & Suite Breakdown (tests/)"
Add-Table $body @("Layer", "Test File", "Tests", "Key Scenarios Verified", "Status") @(
  @("Unit (Pricing)", "tests/unit/pricing.test.js", "6", "Rounding, tiered brackets (10k/20k), promo codes, tax-exempt orders", "Passed"),
  @("Unit (Inventory)", "tests/unit/inventory.test.js", "4", "SKU normalization, defensive copy isolation, category filter, duplicate SKU merge", "Passed"),
  @("Edge Cases", "tests/edge-cases/validationAndErrors.test.js", "7", "NaN/Infinity, negatives, unmet promo minimums, atomic failure, double-cancel", "Passed"),
  @("Integration", "tests/integration/orderService.test.js", "4", "Spy/stub paymentGateway contract, promo & gateway failure rollbacks, refund flow", "Passed"),
  @("System (HTTP)", "tests/system/api.system.test.js", "3", "Live server on port 0, request IDs, persistence, 400/404/413 error responses", "Passed"),
  @("UAT", "tests/uat/userAcceptance.test.js", "2", "Sell-out 409 conflict + cancel restock; safe retry after card decline", "Passed"),
  @("Performance", "tests/performance/benchmark.test.js", "2", "10,000 O(1) SKU lookups (<100 ms) & 1,000 end-to-end orders (<500 ms)", "Passed")
) @(1400, 2600, 700, 3660, 1000)

# ==================== SECTION 5 ====================
Add-Heading1 $body "5. Observed Code Coverage & Performance Results"
Add-Heading2 $body "5.1 Code Coverage Metrics (npm run test:coverage)"
Add-Table $body @("Module", "Line Coverage", "Branch Coverage", "Function Coverage", "Notes") @(
  @("src/errors.js", "100.00%", "100.00%", "100.00%", "All custom error constructors covered"),
  @("src/pricing.js", "100.00%", "100.00%", "100.00%", "100% path coverage across rules & guards"),
  @("src/orderService.js", "93.89%", "86.21%", "88.89%", "Rollbacks, refunds & DI paths verified"),
  @("src/server.js", "91.67%", "76.60%", "77.78%", "All HTTP endpoints & error mappers tested"),
  @("src/inventory.js", "83.78%", "70.73%", "88.89%", "Atomic reservations & indexes covered"),
  @("TOTAL (All Files)", "92.46%", "84.48%", "89.19%", "28 / 28 tests passing in 374.40 ms")
) @(2000, 1400, 1500, 1600, 2860)

Add-Heading2 $body "5.2 Performance Optimization & Benchmark Evidence"
Add-Bullet $body "Catalog Lookup Optimization: " "Replaced linear O(n) scans with Map-backed SKU and category indexing. Benchmark of 10,000 lookups across 5,000 products completed in 26.41 ms (SLA target: < 100 ms)."
Add-Bullet $body "Order Throughput Benchmark: " "Two-phase validation minimizes object cloning during stock checks. 1,000 end-to-end OrderService.createOrder() executions completed in 37.69 ms (SLA target: < 500 ms)."

# ==================== SECTION 6 ====================
Add-Heading1 $body "6. Debugging Case Study — Defect DEF-001"
Add-Bullet $body "Symptom: " "System test POST /orders with an oversized (> 64 KB) JSON body failed with TypeError: fetch failed (SocketError: other side closed) instead of receiving HTTP 413 Payload Too Large."
Add-Bullet $body "Root Cause: " "readJsonBody() in src/server.js called req.destroy() immediately when totalBytes exceeded MAX_BODY_BYTES, closing the shared TCP socket before sendJson() could write the 413 JSON payload."
Add-Bullet $body "Resolution & Verification: " "Replaced req.destroy() with req.pause() in readJsonBody() and added Connection: close on 413 responses in sendJson(). Re-running npm run test:coverage verified all 28 tests passing."

# ==================== SECTION 7 ====================
Add-Heading1 $body "7. Complete GitHub Process, CI/CD Pipeline & Governance"
Add-Para $body "To make software quality enforcement automatic across every commit, pull request, and collaborator, the full GitHub engineering lifecycle was configured and pushed to https://github.com/Pintu87637/phase4-testing-qa:"

Add-Heading2 $body "7.1 Repository Initialization, .gitignore & Remote Sync"
Add-Bullet $body "Repository Setup: " "Initialized local Git on branch main (git init -b main) with .gitignore excluding node_modules/, *.cpuprofile, and OS metadata (.DS_Store)."
Add-Bullet $body "Remote Integration: " "Configured origin remote to https://github.com/Pintu87637/phase4-testing-qa.git with clean commit history tracking application modules, test suites, CI workflows, and generated QA reports."

Add-Heading2 $body "7.2 Branching Strategy & Local Pre-Push Verification (CONTRIBUTING.md)"
Add-Bullet $body "Structured Branching: " "Changes follow feat/<short-name> for features, fix/<defect-id>-<short-name> for defect fixes, and docs/<short-name> for documentation updates rather than committing untested work to main."
Add-Bullet $body "Local Quality Gate: " "Contributors run test:unit, test:edge, test:integration, test:system, test:uat, test:perf, and test:coverage locally prior to pushing."

Add-Heading2 $body "7.3 Automated GitHub Actions CI Pipeline (.github/workflows/ci.yml)"
Add-Bullet $body "Triggers & Runner: " "Workflow 'Phase 4 QA CI Pipeline' triggers automatically on every push and pull_request to main, running on ubuntu-latest with Node.js 24.x (actions/checkout@v4 and actions/setup-node@v4)."
Add-Bullet $body "Sequential Verification Stages: " "Executes all 7 verification steps in order: npm run test:unit -> test:edge -> test:integration -> test:system -> test:uat -> test:perf -> test:coverage. Any failing test or SLA violation blocks PR merge, and live build status is displayed via the README.md CI badge."

Add-Heading2 $body "7.4 Pull Request Governance & Peer Code Review"
Add-Bullet $body "PR Checklist (.github/PULL_REQUEST_TEMPLATE.md): " "Every Pull Request automatically populates a mandatory QA verification checklist covering all 6 testing layers, coverage checks, and defect/issue linking."
Add-Bullet $body "Peer Review Rubric (docs/CODE_REVIEW_CHECKLIST.md): " "Reviewers verify boundary checks, integer-cent math, atomic compensating rollbacks, defensive copies, typed HTTP errors, O(1) Map indexing, and test assertions before squash-and-merge."

Add-Heading2 $body "7.5 Standardized Issue & Defect Tracking (.github/ISSUE_TEMPLATE/)"
Add-Bullet $body "QA Defect Reports (bug_report.md): " "Structured [DEFECT] template capturing module/endpoint, input payload, observed vs. expected behavior, severity (Critical/High/Medium/Low), X-Request-Id trace header, and Node.js version."
Add-Bullet $body "Test & UAT Proposals (test_case_request.md): " "Structured [TEST] template capturing target testing layer and Given/When/Then scenarios for continuous regression expansion."

Add-Table $body @("GitHub Process Artifact", "Repository Path", "Lifecycle Role & Gate") @(
  @("CI Pipeline Workflow", ".github/workflows/ci.yml", "Automated 7-stage test & coverage verification on push/PR (Node 24.x)"),
  @("Pull Request Template", ".github/PULL_REQUEST_TEMPLATE.md", "Enforces pre-merge QA checklist & peer review sign-off"),
  @("Bug Report Template", ".github/ISSUE_TEMPLATE/bug_report.md", "Standardizes defect reproduction, severity & X-Request-Id tracing"),
  @("Test Case Proposal", ".github/ISSUE_TEMPLATE/test_case_request.md", "Captures Given/When/Then scenarios for new edge cases & UAT"),
  @("Contributing Guide", "CONTRIBUTING.md", "Defines feat/fix/docs branching, local verification & merge workflow"),
  @("Ignore Rules", ".gitignore", "Prevents node_modules, CPU profiles & temp artifacts from entering Git"),
  @("Code Review Rubric", "docs/CODE_REVIEW_CHECKLIST.md", "Evaluates correctness, modularity, defensive copies, security & coverage")
) @(2200, 3200, 3960)

# ==================== SECTION 8 ====================
Add-Heading1 $body "8. Conclusion"
Add-Para $body "By combining modular architecture, a comprehensive 6-layer testing pyramid (28/28 tests passing, 92.46% line coverage), real defect debugging (DEF-001), performance SLA benchmarking, peer code review standards, and automated GitHub Actions CI, OrderFlow QA successfully fulfills all Phase 4 Testing and Quality Assurance objectives and demonstrates production-ready software engineering."

$contentTypes = @'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>
'@

$rootRels = @'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>
'@

$documentXml = @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
$($body.ToString())
    <w:sectPr>
      <w:pgSz w:w="12240" w:h="15840"/>
      <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>
"@

$zipStream = [System.IO.File]::Open($outputDocx, [System.IO.FileMode]::Create)
$archive = New-Object System.IO.Compression.ZipArchive($zipStream, [System.IO.Compression.ZipArchiveMode]::Create, $false)

function Add-ZipEntry([System.IO.Compression.ZipArchive]$arch, [string]$entryName, [string]$content) {
  $entry = $arch.CreateEntry($entryName, [System.IO.Compression.CompressionLevel]::Optimal)
  $writer = New-Object System.IO.StreamWriter($entry.Open(), (New-Object System.Text.UTF8Encoding($false)))
  $writer.Write($content)
  $writer.Dispose()
}

Add-ZipEntry $archive "[Content_Types].xml" $contentTypes
Add-ZipEntry $archive "_rels/.rels" $rootRels
Add-ZipEntry $archive "word/document.xml" $documentXml

$archive.Dispose()
$zipStream.Dispose()
Remove-Item -Recurse -Force $buildDir
Write-Output "Generated formatted report: $outputDocx"
