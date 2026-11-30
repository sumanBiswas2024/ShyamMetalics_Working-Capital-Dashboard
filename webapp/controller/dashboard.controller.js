sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/m/MessageToast",
	"sap/m/MessageBox",
	"sap/viz/ui5/controls/Popover",
	"sap/ui/export/Spreadsheet",
	"sap/ui/export/EdmType",
	"sap/ui/table/Column",
	"sap/m/VBox",
	"sap/m/Text",
	"Z_Working_Capital_Shyam_Metalics/model/mockData"
	], function(Controller, JSONModel, MessageToast, MessageBox, VizPopover, Spreadsheet, EdmType, TableColumn, VBox, Text, MockData) {
	"use strict";

	return Controller.extend("Z_Working_Capital_Shyam_Metalics.controller.dashboard", {
		onInit: function() {
			this._oData = MockData;
			var oInitialData = Object.assign({}, this._oData);
			oInitialData.scenario = "company";
			oInitialData.kpiScope = "As on " + this._oData.asOf;
			oInitialData.isCompanyScenario = true;
			oInitialData.isProfitCenterScenario = false;
			oInitialData.selectedProfitCenters = [];
			oInitialData.selectedProfitCenterKeys = [];
			oInitialData.profitCenterSort = "nwc";
			oInitialData.profitCenterOptions = [{ code: "ALL", label: "All profit centers" }].concat(this._getProfitCenterData().map(function(oPC) {
				return { code: oPC.code, label: oPC.code + " · " + oPC.name };
			}));
			oInitialData.profitCenterComparison = [];
			oInitialData.profitCenterPositionRows = [];
			var oObservations = this._buildProfitCenterObservations();
			Object.keys(oObservations).forEach(function(sKey) { oInitialData[sKey] = oObservations[sKey]; });
			var oDashboardModel = new JSONModel(oInitialData);
			oDashboardModel.setProperty("/bridgeSvg", this._buildBridgeSvg());
			this.getView().setModel(oDashboardModel, "dashboard");
			this._syncProfitCenterMatrixColumns([]);
			this._applyScenarioKpis();
		},

		_getProfitCenterData: function() {
			return this._oData.entitySets.ProfitCenterWorkingCapital;
		},

		_getTotalRecord: function() {
			return this._oData.entitySets.TotalWorkingCapital[0];
		},

		_summarizeProfitCenters: function(aProfitCenters) {
			return aProfitCenters.reduce(function(oTotal, oPC) {
				var nAssets = oPC.debtors + oPC.inventory + oPC.stores;
				var nLiabilities = oPC.liabilities;
				oTotal.assets += nAssets;
				oTotal.liabilities += nLiabilities;
				oTotal.nwc += nAssets - nLiabilities;
				oTotal.debtors += oPC.debtors;
				return oTotal;
			}, { assets: 0, liabilities: 0, nwc: 0, debtors: 0 });
		},

		_buildProfitCenterComparison: function(sSortBy) {
			var aPCs = this._getProfitCenterData();
			var aSelected = this.getView().getModel("dashboard").getProperty("/selectedProfitCenters") || [];
			if (!aSelected.length) { return []; }
			aPCs = aPCs.filter(function(oPC) { return aSelected.indexOf(oPC.code) !== -1; });
			var oTotals = this._summarizeProfitCenters(aPCs);
			var nMaxAssets = Math.max.apply(null, aPCs.map(function(oPC) { return oPC.debtors + oPC.inventory + oPC.stores; }));
			var nMaxLiabilities = Math.max.apply(null, aPCs.map(function(oPC) { return oPC.liabilities; }));
			var nMaxNwc = Math.max.apply(null, aPCs.map(function(oPC) { return Math.abs(oPC.debtors + oPC.inventory + oPC.stores - oPC.liabilities); }));
			var aRows = aPCs.map(function(oPC) {
				var nAssets = oPC.debtors + oPC.inventory + oPC.stores;
				var nLiabilities = oPC.liabilities;
				var nNwc = nAssets - nLiabilities;
				return {
					code: oPC.code,
					name: oPC.name,
					assetsDisplay: nAssets.toFixed(2),
					liabilitiesDisplay: nLiabilities.toFixed(2),
					nwcDisplay: nNwc.toFixed(2),
					assetsValue: nAssets,
					liabilitiesValue: nLiabilities,
					nwcValue: nNwc,
					assetsBar: nMaxAssets ? nAssets / nMaxAssets * 100 : 0,
					liabilitiesBar: nMaxLiabilities ? nLiabilities / nMaxLiabilities * 100 : 0,
					nwcBar: nMaxNwc ? Math.abs(nNwc) / nMaxNwc * 100 : 0,
					shareDisplay: (nNwc / oTotals.nwc * 100).toFixed(1) + "%",
					ratioValue: nAssets / nLiabilities,
					ratioDisplay: (nAssets / nLiabilities).toFixed(2),
				ratioState: nAssets / nLiabilities < 1 ? "Warning" : "Success",
					rowType: "Active"
				};
			});
			var mSortKey = { nwc: "nwcValue", assets: "assetsValue", liabilities: "liabilitiesValue", ratio: "ratioValue" };
			aRows.sort(function(a, b) { return b[mSortKey[sSortBy] || "nwcValue"] - a[mSortKey[sSortBy] || "nwcValue"]; });
			aRows.push({
				code: "Total (" + aPCs.length + " PCs)", name: "", assetsDisplay: oTotals.assets.toFixed(2), liabilitiesDisplay: oTotals.liabilities.toFixed(2),
				nwcDisplay: oTotals.nwc.toFixed(2), assetsValue: oTotals.assets, liabilitiesValue: oTotals.liabilities, nwcValue: oTotals.nwc,
				assetsBar: 100, liabilitiesBar: 100, nwcBar: 100, shareDisplay: "100.0%",
				ratioValue: oTotals.assets / oTotals.liabilities, ratioDisplay: (oTotals.assets / oTotals.liabilities).toFixed(2),
				ratioState: "None", rowType: "Inactive", highlight: "Information", isTotal: true
			});
			return aRows;
		},

		_buildProfitCenterObservations: function() {
			var aPCs = this._getProfitCenterData().map(function(oPC) {
				var nAssets = oPC.debtors + oPC.inventory + oPC.stores;
				var nLiabilities = oPC.liabilities;
				return { code: oPC.code, name: oPC.name, nwc: nAssets - nLiabilities, ratio: nAssets / nLiabilities };
			});
			var oTotals = this._summarizeProfitCenters(this._getProfitCenterData());
			var aByNwc = aPCs.slice().sort(function(a, b) { return b.nwc - a.nwc; });
			var aByRatio = aPCs.slice().sort(function(a, b) { return a.ratio - b.ratio; });
			return {
				topThreeShare: (aByNwc.slice(0, 3).reduce(function(nSum, oPC) { return nSum + oPC.nwc; }, 0) / oTotals.nwc * 100).toFixed(1),
				topThreeCodes: aByNwc.slice(0, 3).map(function(oPC) { return oPC.code; }).join(", "),
				lowestRatio: aByRatio[0].ratio.toFixed(2),
				lowestRatioCode: aByRatio[0].code,
				lowestRatioName: aByRatio[0].name,
				highestRatio: aByRatio[aByRatio.length - 1].ratio.toFixed(2),
				highestRatioCode: aByRatio[aByRatio.length - 1].code,
				highestRatioName: aByRatio[aByRatio.length - 1].name
			};
		},

		_buildProfitCenterPositionRows: function() {
			var aSelected = this.getView().getModel("dashboard").getProperty("/selectedProfitCenters") || [];
			if (!aSelected.length) { return []; }
			var aPCs = this._getProfitCenterData().filter(function(oPC) { return aSelected.indexOf(oPC.code) !== -1; });
			var oTotals = this._summarizeProfitCenters(aPCs);
			var aDefinitions = [
				{ sr: "1", label: "Debtors (Net of advances)", key: "debtors", sign: 1 },
				{ sr: "2", label: "Inventory (RM+FG+BP)", key: "inventory", sign: 1 },
				{ sr: "3", label: "Inventory (Stores)", key: "stores", sign: 1 },
				{ sr: "A", label: "Current Assets (Net)", kind: "assets", highlight: "Success" },
				{ sr: "4", label: "Creditors", key: "creditors", sign: -1 },
				{ sr: "5", label: "Advance to Creditor", key: "advance", sign: -1 },
				{ sr: "6", label: "LC Creditors (Import)", key: "lcImport", sign: -1 },
				{ sr: "7", label: "LC Creditors (Domestic)", key: "lcDomestic", sign: -1 },
				{ sr: "8", label: "A. Treds (MSME Bill Disc.)", key: "treds", sign: -1 },
				{ sr: "9", label: "WCDL", key: "wcdl", sign: -1 },
				{ sr: "10", label: "CC A/c", key: "ccAccount", sign: -1 },
				{ sr: "", label: "Bank Financed Creditors (Sub-Total)", key: "bankFinanced", sign: -1 },
				{ sr: "B", label: "Current Liabilities (Net)", kind: "liabilities", highlight: "Warning" },
				{ sr: "", label: "Net Working Capital (A + B)", kind: "nwc", highlight: "Information" },
				{ sr: "", label: "Working Capital Ratio", kind: "ratio" }
			];
			return aDefinitions.map(function(oDef) {
				var oRow = { sr: oDef.sr, label: oDef.label, highlight: oDef.highlight || "None" };
				var nTotal = 0;
				aPCs.forEach(function(oPC) {
					var nAssets = oPC.debtors + oPC.inventory + oPC.stores;
					var nLiabilities = oPC.liabilities;
					var nValue;
					if (oDef.kind === "assets") { nValue = nAssets; }
					else if (oDef.kind === "liabilities") { nValue = -nLiabilities; }
					else if (oDef.kind === "nwc") { nValue = nAssets - nLiabilities; }
					else if (oDef.kind === "ratio") { nValue = nAssets / nLiabilities; }
					else { nValue = oPC[oDef.key] * oDef.sign; }
					oRow[oPC.code] = oDef.kind === "ratio" ? nValue.toFixed(2) + "x" : this._formatBalance(nValue);
					if (oDef.kind !== "ratio") { nTotal += nValue; }
				}, this);
				if (oDef.kind === "ratio") { oRow.TOTAL = (oTotals.assets / oTotals.liabilities).toFixed(2) + "x"; }
				else { oRow.TOTAL = this._formatBalance(nTotal); }
				return oRow;
			}, this);
		},

		_syncProfitCenterMatrixColumns: function(aSelected) {
			var oTable = this.byId("profitCenterPositionTable");
			if (!oTable) { return; }
			oTable.getColumns().slice(1).forEach(function(oColumn) { oTable.removeColumn(oColumn); oColumn.destroy(); });
			var aPCs = this._getProfitCenterData().filter(function(oPC) { return aSelected.indexOf(oPC.code) !== -1; });
			aPCs.forEach(function(oPC) {
				oTable.addColumn(new TableColumn({
					width: "8rem",
					hAlign: "End",
					label: new VBox({ items: [new Text({ text: oPC.code }), new Text({ text: oPC.name }).addStyleClass("profitCenterSubLabel")] }).addStyleClass("matrixColumnLabel"),
					template: new Text({ text: "{dashboard>" + oPC.code + "}" })
				}));
			});
		if (aPCs.length) {
			oTable.addColumn(new TableColumn({
				width: "8rem",
				hAlign: "End",
				label: new VBox({ items: [new Text({ text: "Selected Total" }), new Text({ text: aPCs.length + " profit center(s)" }).addStyleClass("profitCenterSubLabel")] }).addStyleClass("matrixColumnLabel"),
				template: new Text({ text: "{dashboard>TOTAL}" })
			}));
		}
		},

		_formatBalance: function(nValue) {
			return nValue < 0 ? Math.abs(nValue).toFixed(2) + "-" : nValue.toFixed(2);
		},

		_applyScenarioKpis: function() {
			var oModel = this.getView().getModel("dashboard");
			var aSelected = oModel.getProperty("/selectedProfitCenters") || [];
			var oTotals = aSelected.length ? this._summarizeProfitCenters(this._getProfitCenterData().filter(function(oPC) {
				return aSelected.indexOf(oPC.code) !== -1;
			})) : this._getTotalRecord();
			var nAssets = oTotals.assets;
			var nLiabilities = oTotals.liabilities;
			oModel.setProperty("/assets", nAssets.toFixed(2));
			oModel.setProperty("/liabilities", nLiabilities.toFixed(2));
			oModel.setProperty("/nwc", (nAssets - nLiabilities).toFixed(2));
			oModel.setProperty("/ratio", nLiabilities ? (nAssets / nLiabilities).toFixed(2) : "0.00");
			oModel.setProperty("/debtors", oTotals.debtors.toFixed(2));
			oModel.setProperty("/debtorShare", nAssets ? (oTotals.debtors / nAssets * 100).toFixed(1) : "0.0");
			var sScope = !aSelected.length ? "Company total · all profit centers" : aSelected.length === this._getProfitCenterData().length ? "Selected · all profit centers" : "Selected · " + aSelected.length + " profit center(s)";
			oModel.setProperty("/kpiScope", sScope + " · As on " + oModel.getProperty("/asOf"));
			if (oModel.getProperty("/scenario") === "profitCenter") {
				oModel.setProperty("/profitCenterComparison", this._buildProfitCenterComparison(oModel.getProperty("/profitCenterSort")));
				oModel.setProperty("/profitCenterPositionRows", this._buildProfitCenterPositionRows());
				this._syncProfitCenterMatrixColumns(aSelected);
			}
		},

		onScenarioChange: function(oEvent) {
			var oItem = oEvent.getParameter("item");
			var sScenario = oItem ? oItem.getKey() : oEvent.getSource().getSelectedKey();
			var oModel = this.getView().getModel("dashboard");
			oModel.setProperty("/scenario", sScenario);
			oModel.setProperty("/isCompanyScenario", sScenario === "company");
			oModel.setProperty("/isProfitCenterScenario", sScenario === "profitCenter");
			this._applyScenarioKpis();
		},

		onProfitCenterChange: function(oEvent) {
			var oControl = oEvent.getSource();
			var aKeys = oControl.getSelectedKeys();
			var aAllCodes = this._getProfitCenterData().map(function(oPC) { return oPC.code; });
			var oChangedItem = oEvent.getParameter("changedItem");
			var bSelected = oEvent.getParameter("selected");
			var bSelectAll = oChangedItem && oChangedItem.getKey() === "ALL" && bSelected;
			var aSelected = bSelectAll || (aKeys.indexOf("ALL") !== -1 && aKeys.length === 1) ? aAllCodes : aKeys.filter(function(sKey) { return sKey !== "ALL"; });
			if (oChangedItem && oChangedItem.getKey() === "ALL" && !bSelected) { aSelected = aKeys.filter(function(sKey) { return sKey !== "ALL"; }); }
			var aDisplayKeys = bSelectAll || aSelected.length === aAllCodes.length ? ["ALL"] : aSelected;
			oControl.setSelectedKeys(aDisplayKeys);
			var oModel = this.getView().getModel("dashboard");
			oModel.setProperty("/selectedProfitCenterKeys", aDisplayKeys);
			oModel.setProperty("/selectedProfitCenters", aSelected);
			this._applyScenarioKpis();
		},

		onProfitCenterSortChange: function(oEvent) {
			var oItem = oEvent.getParameter("item");
			var sSortBy = oItem ? oItem.getKey() : oEvent.getSource().getSelectedKey();
			var oModel = this.getView().getModel("dashboard");
			oModel.setProperty("/profitCenterSort", sSortBy);
			oModel.setProperty("/profitCenterComparison", this._buildProfitCenterComparison(sSortBy));
		},

		onProfitCenterRowPress: function(oEvent) {
			var oPressedItem = oEvent.getParameter("listItem") || oEvent.getSource();
			var oContext = oPressedItem.getBindingContext("dashboard");
			var sCode = oContext && oContext.getProperty("code");
			if (sCode && sCode.indexOf("Total (") !== 0) {
				this.byId("profitCenterFilter").setSelectedKeys([sCode]);
				this.getView().getModel("dashboard").setProperty("/selectedProfitCenterKeys", [sCode]);
				this.getView().getModel("dashboard").setProperty("/selectedProfitCenters", [sCode]);
				this._applyScenarioKpis();
			}
		},

		onExportProfitCenter: function() {
			var aSelected = this.getView().getModel("dashboard").getProperty("/selectedProfitCenters") || [];
			var aPCs = this._getProfitCenterData().filter(function(oPC) { return aSelected.indexOf(oPC.code) !== -1; });
			var aRows = this.getView().getModel("dashboard").getProperty("/profitCenterPositionRows");
			var aColumns = [
				{ label: "No.", property: "sr", type: EdmType.String },
				{ label: "Particulars", property: "label", type: EdmType.String }
			].concat(aPCs.map(function(oPC) { return { label: oPC.code + " " + oPC.name, property: oPC.code, type: EdmType.String }; }));
			aColumns.push({ label: "Total", property: "TOTAL", type: EdmType.String });
			var oSpreadsheet = new Spreadsheet({
				workbook: { columns: aColumns, context: { sheetName: "Profit Center Position" } },
				dataSource: aRows,
				fileName: "Working_Capital_Profit_Center.xlsx"
			});
			oSpreadsheet.build().then(function() {
				oSpreadsheet.destroy();
			}, function() {
				oSpreadsheet.destroy();
				MessageBox.error("The profit center workbook could not be created.");
			});
		},

		_buildBridgeSvg: function() {
			var d = this._oData;
			var aSteps = [
				{ label: ["Debtors"], amount: parseFloat(d.debtors), kind: "delta" },
				{ label: ["Inventory", "(RM+FG+BP)"], amount: parseFloat(d.inventory), kind: "delta" },
				{ label: ["Inventory", "(Stores)"], amount: parseFloat(d.stores), kind: "delta" },
				{ label: ["Current Assets", "(Net)"], amount: parseFloat(d.assets), kind: "total" },
				{ label: ["Creditors"], amount: -parseFloat(d.creditors), kind: "delta" },
				{ label: ["Advance to", "Creditor"], amount: -parseFloat(d.advance), kind: "delta" },
				{ label: ["LC Creditors", "(Import)"], amount: -parseFloat(d.lcImport), kind: "delta" },
				{ label: ["LC Creditors", "(Domestic)"], amount: -parseFloat(d.lcDomestic), kind: "delta" },
				{ label: ["A. Treds", "(MSME Bill Disc.)"], amount: -parseFloat(d.treds), kind: "delta" },
				{ label: ["WCDL"], amount: -parseFloat(d.wcdl), kind: "delta" },
				{ label: ["CC A/c"], amount: -parseFloat(d.ccAccount), kind: "delta" },
				{ label: ["Net Working", "Capital"], amount: parseFloat(d.nwc), kind: "total" }
			];
			var nWidth = 1200, nHeight = 560, nTop = 40, nPlotHeight = 390;
			var nMin = -110, nMax = 140, nLeft = 65, nStep = 92, nBarWidth = 48;
			var y = function(nValue) { return nTop + (nMax - nValue) * nPlotHeight / (nMax - nMin); };
			var f = function(nValue) { return Math.abs(nValue).toFixed(2); };
			var aParts = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 560" width="100%" height="100%" role="img" aria-label="Working capital bridge in Crores">'];
			aParts.push('<style>.wc-axis{font:12px Arial,sans-serif;fill:#526176}.wc-value{font:600 12px Arial,sans-serif;fill:#172b45}.wc-label{font:11px Arial,sans-serif;fill:#26374d}.wc-grid{stroke:#dce3eb;stroke-width:1}.wc-connector{stroke:#8795a7;stroke-width:1.5;stroke-dasharray:4 3}</style>');
			[-100, -50, 0, 50, 100].forEach(function(nTick) {
				var nY = y(nTick);
				aParts.push('<line class="wc-grid" x1="' + nLeft + '" y1="' + nY + '" x2="1185" y2="' + nY + '"/><text class="wc-axis" x="' + (nLeft - 10) + '" y="' + (nY + 4) + '" text-anchor="end">' + nTick + '</text>');
			});
			aParts.push('<text class="wc-axis" x="18" y="24">Crores</text>');
			var nCumulative = 0;
			aSteps.forEach(function(oStep, i) {
				var nX = nLeft + 14 + i * nStep;
				var nStart = oStep.kind === "total" ? 0 : nCumulative;
				var nEnd = oStep.kind === "total" ? oStep.amount : nCumulative + oStep.amount;
				var nTopY = y(Math.max(nStart, nEnd));
				var nBottomY = y(Math.min(nStart, nEnd));
				var sColor = oStep.kind === "total" ? (i === aSteps.length - 1 ? "#315b8f" : "#276b32") : (oStep.amount >= 0 ? (i === 0 ? "#388e3c" : "#3183d8") : "#ef6b21");
				if (i > 0) {
					var nPrevX = nLeft + 14 + (i - 1) * nStep + nBarWidth;
					aParts.push('<line class="wc-connector" x1="' + nPrevX + '" y1="' + y(nCumulative) + '" x2="' + nX + '" y2="' + y(nCumulative) + '"/>');
				}
				aParts.push('<rect x="' + nX + '" y="' + nTopY + '" width="' + nBarWidth + '" height="' + Math.max(3, nBottomY - nTopY) + '" rx="2" fill="' + sColor + '"/>');
				var sValue = oStep.amount < 0 ? '(' + f(oStep.amount) + ')' : f(oStep.amount);
				aParts.push('<text class="wc-value" x="' + (nX + nBarWidth / 2) + '" y="' + Math.max(18, nTopY - 7) + '" text-anchor="middle">' + sValue + '</text>');
				oStep.label.forEach(function(sLine, nLine) {
					aParts.push('<text class="wc-label" x="' + (nX + nBarWidth / 2) + '" y="' + (nTop + nPlotHeight + 35 + nLine * 15) + '" text-anchor="middle">' + sLine + '</text>');
				});
				nCumulative = oStep.kind === "total" ? oStep.amount : nEnd;
			});
			aParts.push('<text class="wc-axis" x="' + (nWidth - 18) + '" y="' + (nHeight - 6) + '" text-anchor="end">Working capital bridge</text></svg>');
			return aParts.join("");
		},

		onAfterRendering: function() {
			if (this._chartsConfigured) {
				return;
			}
			this._chartsConfigured = true;
			var aChartSettings = [
				{ id: "comparisonChart", palette: ["#398e32", "#f97316"] },
				{ id: "assetChart", palette: ["#388e2f", "#347fe0", "#f5b400"] },
				{ id: "liabilityChart", palette: ["#347fe0", "#f97316", "#378d32", "#eab308", "#8b5fc0", "#13a0aa", "#ec5a88"] }
			];
			aChartSettings.forEach(function(oSetting) {
				var oChart = this.byId(oSetting.id);
				if (oChart) {
					var bDonut = oSetting.id === "assetChart" || oSetting.id === "liabilityChart";
						var oPlotArea = {
							dataLabel: bDonut ? { visible: true, type: "percentage", hideWhenOverlap: false } : { visible: true, type: "value", hideWhenOverlap: false, formatString: "#,##0.00" },
							colorPalette: oSetting.palette
						};
					oChart.setVizProperties({
						title: { visible: false },
						legend: { visible: false },
							plotArea: oPlotArea,
						valueAxis: { title: { visible: false }, label: { visible: true, formatString: "#,##0" } },
							categoryAxis: { title: { visible: false }, label: { visible: true, hideWhenOverlap: false, style: { fontSize: "12px" } } }
					});
					if (bDonut) {
						oChart.setVizScales([{ feed: "color", palette: oSetting.palette }]);
					}
					var oPopover = new VizPopover();
					oPopover.connect(oChart.getVizUid());
					this.getView().addDependent(oPopover);
				}
			}, this);
		},

		onGo: function() {
			var sCompany = this.byId("companyCode").getValue().trim();
			var oFrom = this.byId("dateFrom").getDateValue();
			var oTo = this.byId("dateTo").getDateValue();
			var aMissing = [];
			if (!sCompany) { aMissing.push("Company Code"); this.byId("companyCode").setValueState("Error").setValueStateText("Company code is required"); }
			else { this.byId("companyCode").setValueState("None"); }
			if (!oFrom) { aMissing.push("Posting Date From"); this.byId("dateFrom").setValueState("Error"); }
			else { this.byId("dateFrom").setValueState("None"); }
			if (!oTo) { aMissing.push("Posting Date To"); this.byId("dateTo").setValueState("Error"); }
			else { this.byId("dateTo").setValueState("None"); }
			if (aMissing.length) { MessageBox.error("Enter the required filters: " + aMissing.join(", ") + "."); return; }
			if (oFrom > oTo) { this.byId("dateTo").setValueState("Error"); MessageBox.error("Posting Date To must be on or after Posting Date From."); return; }
			var sAsOf = this._formatDate(oTo);
			var oModel = this.getView().getModel("dashboard");
			oModel.setProperty("/asOf", sAsOf);
			this._applyScenarioKpis();
			MessageToast.show(oModel.getProperty("/scenario") === "profitCenter" ? "Profit center view updated for " + sCompany + "." : "Working capital data loaded for company " + sCompany + ".");
		},

		onReset: function() {
			this.byId("companyCode").setValue("").setValueState("None");
			this.byId("dateFrom").setDateValue(null).setValueState("None");
			this.byId("dateTo").setDateValue(null).setValueState("None");
			this.byId("profitCenterFilter").setSelectedKeys([]);
			this.getView().getModel("dashboard").setProperty("/selectedProfitCenterKeys", []);
			this.getView().getModel("dashboard").setProperty("/selectedProfitCenters", []);
			this._applyScenarioKpis();
			MessageToast.show("Filters cleared. Enter company code and posting date range to continue.");
		},

		onCompanyHelp: function() {
			var sCompanies = this._oData.companies.map(function(oCompany) {
				return oCompany.code + " – " + oCompany.name;
			}).join("\n");
			MessageBox.information("Demo company codes:\n" + sCompanies);
		},

		_formatDate: function(oDate) {
			var pad = function(n) { return n < 10 ? "0" + n : n; };
			return pad(oDate.getDate()) + "." + pad(oDate.getMonth() + 1) + "." + oDate.getFullYear();
		}
	});
});
