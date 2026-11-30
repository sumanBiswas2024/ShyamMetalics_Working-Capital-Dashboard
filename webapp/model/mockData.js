sap.ui.define([], function() {
	"use strict";

	// Demo figures follow the supplied SAP GUI report screenshot (amounts in Crores).
	return {
		companies: [
			{ code: "1000", name: "Shyam Metalics and Energy Ltd." },
			{ code: "2000", name: "Demo Steel Processing Ltd." }
		],
		companyCode: "1000",
		postingDateFrom: "01.01.2024",
		postingDateTo: "31.03.2024",
		assets: "117.39",
		liabilities: "212.92",
		nwc: "-95.53",
		ratio: "0.55",
		debtors: "82.39",
		inventory: "25.00",
		stores: "10.00",
		creditors: "38.00",
		advance: "18.00",
		bankFinanced: "156.92",
		lcImport: "22.00",
		lcDomestic: "83.92",
		treds: "15.00",
		wcdl: "20.00",
		ccAccount: "16.00",
		debtorShare: "70.18",
		asOf: "31.03.2024",
		comparisonData: [
			{ category: "Net Working Capital", currentAssets: 117.39, currentLiabilities: 212.92 }
		],
		comparisonLegend: [
			{ label: "Current Assets", color: "#398e32" },
			{ label: "Current Liabilities", color: "#f97316" }
		],
		assetComposition: [
			{ category: "Debtors (Net of Advances)", legend: "Debtors (Net of Advances) · 82.39 Cr.", amount: 82.39, color: "#388e2f" },
			{ category: "Inventory (RM+FG+BP)", legend: "Inventory (RM+FG+BP) · 25.00 Cr.", amount: 25.00, color: "#347fe0" },
			{ category: "Inventory (Stores)", legend: "Inventory (Stores) · 10.00 Cr.", amount: 10.00, color: "#f5b400" }
		],
		liabilityComposition: [
			{ category: "Creditors", legend: "Creditors · 38.00 Cr.", amount: 38.00, color: "#347fe0" },
			{ category: "Advance to Creditor", legend: "Advance to Creditor · 18.00 Cr.", amount: 18.00, color: "#f97316" },
			{ category: "LC Creditors (Import)", legend: "LC Creditors (Import) · 22.00 Cr.", amount: 22.00, color: "#378d32" },
			{ category: "LC Creditors (Domestic)", legend: "LC Creditors (Domestic) · 83.92 Cr.", amount: 83.92, color: "#eab308" },
			{ category: "A. Treds (MSME Bill Disc.)", legend: "A. Treds (MSME Bill Disc.) · 15.00 Cr.", amount: 15.00, color: "#8b5fc0" },
			{ category: "WCDL", legend: "WCDL · 20.00 Cr.", amount: 20.00, color: "#13a0aa" },
			{ category: "CC A/c", legend: "CC A/c · 16.00 Cr.", amount: 16.00, color: "#ec5a88" }
		],
		rows: [
			{ sr: "1", label: "Debtors (Net of advances)", amount: "82.39" },
			{ sr: "2", label: "Inventory (RM+FG+BP)", amount: "25.00" },
			{ sr: "3", label: "Inventory (Stores)", amount: "10.00" },
			{ sr: "A", label: "Current Assets (Net)", amount: "117.39", highlight: "Success" },
			{ sr: "4", label: "Creditors", amount: "38.00" },
			{ sr: "5", label: "Advance to Creditor", amount: "18.00" },
			{ sr: "", label: "Bank Financed Creditors", amount: "156.92" },
			{ sr: "6", label: "LC Creditors (Import)", amount: "22.00" },
			{ sr: "7", label: "LC Creditors (Domestic)", amount: "83.92" },
			{ sr: "8", label: "A. Treds (MSME Bill Disc.)", amount: "15.00" },
			{ sr: "9", label: "WCDL", amount: "20.00" },
			{ sr: "10", label: "CC A/c", amount: "16.00" },
			{ sr: "", label: "Bank Financed Creditors (Sub-Total)", amount: "156.92" },
			{ sr: "B", label: "Current Liabilities (Net)", amount: "212.92", highlight: "Warning" },
			{ sr: "", label: "Net Working Capital", amount: "-95.53", highlight: "Information", state: "Error" }
		]
	};
});
