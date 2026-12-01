sap.ui.define([], function() {
	"use strict";

	// Demo figures follow the supplied SAP GUI report screenshot (amounts in Crores).
	var aProfitCenterMaster = [
		["PC1100", "Domestic Sales"], ["PC1200", "Export Sales"], ["PC1300", "Spares & Service"],
		["PC1400", "Projects"], ["PC1500", "Retail"], ["PC1600", "Corporate"],
		["PC1700", "Infrastructure"], ["PC1800", "Logistics"], ["PC1900", "Energy"], ["PC2000", "Other Operations"]
	];
	var aCompanyCodeValueHelp = [
		{ code: "1000", name: "Shyam Metalics and Energy Ltd." },
		{ code: "2000", name: "Demo Steel Processing Ltd." }
	];
	var aProfitCenterValueHelp = aProfitCenterMaster.map(function(aMaster) {
		return { companyCode: "1000", code: aMaster[0], name: aMaster[1] };
	});
	var aWeights = [0.15, 0.14, 0.13, 0.12, 0.11, 0.10, 0.09, 0.07, 0.05, 0.04];
	var mMockTotals = {
		debtors: 82.39, inventory: 25, stores: 10,
		creditors: 38, advance: 18, bankFinanced: 156.92, lcImport: 22, lcDomestic: 83.92,
		treds: 15, wcdl: 20, ccAccount: 16
	};
	var mAllocated = {};
	var aProfitCenterEntitySet = aProfitCenterMaster.map(function(aMaster, i) {
		var oRecord = { companyCode: "1000", code: aMaster[0], name: aMaster[1] };
		Object.keys(mMockTotals).forEach(function(sField) {
			var nValue = i === aWeights.length - 1 ? +(mMockTotals[sField] - (mAllocated[sField] || 0)).toFixed(2) : +((mMockTotals[sField] * aWeights[i]).toFixed(2));
			oRecord[sField] = nValue;
			mAllocated[sField] = (mAllocated[sField] || 0) + nValue;
		});
		oRecord.assets = +(oRecord.debtors + oRecord.inventory + oRecord.stores).toFixed(2);
		oRecord.liabilities = +(oRecord.creditors + oRecord.advance + oRecord.lcImport + oRecord.lcDomestic + oRecord.treds + oRecord.wcdl + oRecord.ccAccount).toFixed(2);
		return oRecord;
	});
	var oTotalEntity = Object.assign({
		companyCode: "1000", asOf: "30.11.2026", currency: "Cr."
	}, mMockTotals);
	oTotalEntity.assets = oTotalEntity.debtors + oTotalEntity.inventory + oTotalEntity.stores;
	oTotalEntity.liabilities = oTotalEntity.creditors + oTotalEntity.advance + oTotalEntity.lcImport + oTotalEntity.lcDomestic + oTotalEntity.treds + oTotalEntity.wcdl + oTotalEntity.ccAccount;
	oTotalEntity.nwc = oTotalEntity.assets - oTotalEntity.liabilities;
	oTotalEntity.ratio = oTotalEntity.assets / oTotalEntity.liabilities;
	oTotalEntity.debtorShare = oTotalEntity.debtors / oTotalEntity.assets * 100;
	return {
		companies: aCompanyCodeValueHelp,
		companyCode: "1000",
		postingDateFrom: "01.11.2026",
		postingDateTo: "30.11.2026",
		assets: oTotalEntity.assets.toFixed(2),
		liabilities: oTotalEntity.liabilities.toFixed(2),
		nwc: oTotalEntity.nwc.toFixed(2),
		ratio: oTotalEntity.ratio.toFixed(2),
		debtors: oTotalEntity.debtors.toFixed(2),
		inventory: oTotalEntity.inventory.toFixed(2),
		stores: oTotalEntity.stores.toFixed(2),
		creditors: "38.00",
		advance: "18.00",
		bankFinanced: "156.92",
		lcImport: "22.00",
		lcDomestic: "83.92",
		treds: "15.00",
		wcdl: "20.00",
		ccAccount: "16.00",
		debtorShare: oTotalEntity.debtorShare.toFixed(2),
		asOf: "30.11.2026",
		// Mock OData-like entity sets: replace these arrays with the corresponding backend entity sets.
		entitySets: {
			CompanyCodeValueHelp: aCompanyCodeValueHelp,
			ProfitCenterValueHelp: aProfitCenterValueHelp,
			TotalWorkingCapital: [oTotalEntity],
			ProfitCenterWorkingCapital: aProfitCenterEntitySet
		},
		profitCenters: aProfitCenterEntitySet,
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
