sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/m/MessageBox",
	"sap/ui/export/Spreadsheet",
	"sap/ui/export/EdmType",
	"sap/ui/table/Column",
	"sap/m/HBox",
	"sap/m/VBox",
	"sap/m/Text",
	"sap/m/Label",
	"sap/m/Dialog",
	"sap/m/SearchField",
	"sap/m/CheckBox",
	"sap/m/List",
	"sap/m/Button",
	"sap/m/StandardListItem",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/base/Log"
], function(Controller, MessageBox, Spreadsheet, EdmType, TableColumn, HBox, VBox, Text, Label, Dialog, SearchField, CheckBox, List, Button, StandardListItem, Filter, FilterOperator, Log) {
	"use strict";

	return Controller.extend("Z_Working_Capital_Shyam_Metalics.controller.profitCenter", {
		initialize: function(oData, oDashboardController) {
			this._oData = oData;
			this._oDashboardController = oDashboardController;
			this._sCompanyCode = "";
			var oModel = this.getView().getModel("dashboard");
			oModel.setProperty("/selectedProfitCenters", []);
			oModel.setProperty("/selectedProfitCenterKeys", []);
			oModel.setProperty("/profitCenterSelectionText", "");
			oModel.setProperty("/profitCenterSort", "nwc");
			this._setProfitCenterOptions(oModel);
			oModel.setProperty("/profitCenterComparison", []);
			oModel.setProperty("/profitCenterPositionRows", []);
			var oObservations = this._buildProfitCenterObservations();
			Object.keys(oObservations).forEach(function(sKey) { oModel.setProperty("/" + sKey, oObservations[sKey]); });
			this._syncProfitCenterMatrixColumns([]);
		},

		_setProfitCenterOptions: function(oModel) {
			oModel.setProperty("/profitCenterOptions", this._getProfitCenterValueHelpData().map(function(oPC) {
				return { companyCode: oPC.companyCode, code: oPC.code, name: oPC.name, label: oPC.code, selected: false };
			}));
		},

		_getProfitCenterValueHelpData: function() {
			var aRecords = this._oData && this._oData.entitySets && this._oData.entitySets.ProfitCenterValueHelp;
			if (!Array.isArray(aRecords) || !this._sCompanyCode) { return []; }
			return aRecords.filter(function(oRecord) { return oRecord && oRecord.companyCode === this._sCompanyCode; }, this);
		},

		setCompanyCode: function(sCompanyCode) {
			if (this._sCompanyCode !== sCompanyCode) {
				this._sCompanyCode = sCompanyCode;
				var oModel = this.getView().getModel("dashboard");
				oModel.setProperty("/selectedProfitCenters", []);
				oModel.setProperty("/selectedProfitCenterKeys", []);
				oModel.setProperty("/profitCenterSelectionText", "");
				this._oDashboardController.byId("profitCenterFilter").setValue("");
				this._setProfitCenterOptions(oModel);
				var oObservations = this._buildProfitCenterObservations();
				Object.keys(oObservations).forEach(function(sKey) { oModel.setProperty("/" + sKey, oObservations[sKey]); });
				this._syncProfitCenterMatrixColumns([]);
			}
		},

		hasCompanyData: function() {
			var aRecords = this._getProfitCenterData();
			if (!aRecords.length) { return false; }
			var aRequiredFields = ["debtors", "inventory", "stores", "assets", "creditors", "advance", "bankFinanced", "lcImport", "lcDomestic", "treds", "wcdl", "ccAccount", "liabilities"];
			var aSeenCodes = [];
			var bValid = aRecords.every(function(oRecord) {
				var bUniqueCode = typeof oRecord.code === "string" && oRecord.code.trim() !== "" && aSeenCodes.indexOf(oRecord.code) === -1;
				if (bUniqueCode) { aSeenCodes.push(oRecord.code); }
				return bUniqueCode && typeof oRecord.name === "string" && oRecord.name.trim() !== "" && aRequiredFields.every(function(sField) {
					var vValue = oRecord[sField];
					return (typeof vValue === "number" && isFinite(vValue)) ||
						(typeof vValue === "string" && vValue.trim() !== "" && isFinite(Number(vValue)));
				});
			});
			if (!bValid) { Log.error("Profit-center entity set contains missing or non-numeric fields for company " + this._sCompanyCode); }
			return bValid;
		},

		applySelection: function() {
			var oModel = this.getView().getModel("dashboard");
			var aSelected = oModel.getProperty("/selectedProfitCenters") || [];
			var oTotals = aSelected.length ? this._summarizeProfitCenters(this._getProfitCenterData().filter(function(oPC) {
				return aSelected.indexOf(oPC.code) !== -1;
			})) : this._oDashboardController._getTotalRecord(this._sCompanyCode);
			if (!oTotals || (aSelected.length && !this.hasCompanyData())) {
				oModel.setProperty("/profitCenterComparison", []);
				oModel.setProperty("/profitCenterPositionRows", []);
				this._syncProfitCenterMatrixColumns([]);
				return false;
			}
			var nAssets = oTotals.assets;
			var nLiabilities = oTotals.liabilities;
			nAssets = Number(nAssets);
			nLiabilities = Number(nLiabilities);
			var nDebtors = Number(oTotals.debtors);
			oModel.setProperty("/assets", nAssets.toFixed(2));
			oModel.setProperty("/liabilities", nLiabilities.toFixed(2));
			oModel.setProperty("/nwc", (nAssets - nLiabilities).toFixed(2));
			oModel.setProperty("/ratio", nLiabilities ? (nAssets / nLiabilities).toFixed(2) : "0.00");
			oModel.setProperty("/debtors", nDebtors.toFixed(2));
			oModel.setProperty("/debtorShare", nAssets ? (nDebtors / nAssets * 100).toFixed(1) : "0.0");
			oModel.setProperty("/profitCenterComparison", this._buildProfitCenterComparison(oModel.getProperty("/profitCenterSort")));
			oModel.setProperty("/profitCenterPositionRows", this._buildProfitCenterPositionRows());
			this._syncProfitCenterMatrixColumns(aSelected);
		},

		_getProfitCenterData: function() {
			var aRecords = this._oData && this._oData.entitySets && this._oData.entitySets.ProfitCenterWorkingCapital;
			if (!Array.isArray(aRecords)) { return []; }
			return this._sCompanyCode ? aRecords.filter(function(oPC) { return oPC && oPC.companyCode === this._sCompanyCode; }, this) : [];
		},

		_summarizeProfitCenters: function(aProfitCenters) {
			return aProfitCenters.reduce(function(oTotal, oPC) {
				var nAssets = Number(oPC.debtors) + Number(oPC.inventory) + Number(oPC.stores);
				var nLiabilities = Number(oPC.liabilities);
				oTotal.assets += nAssets;
				oTotal.liabilities += nLiabilities;
				oTotal.nwc += nAssets - nLiabilities;
				oTotal.debtors += Number(oPC.debtors);
				return oTotal;
			}, { assets: 0, liabilities: 0, nwc: 0, debtors: 0 });
		},

		_buildProfitCenterComparison: function(sSortBy) {
			var aPCs = this._getProfitCenterData();
			var aSelected = this.getView().getModel("dashboard").getProperty("/selectedProfitCenters") || [];
			if (!aSelected.length) { return []; }
			aPCs = aPCs.filter(function(oPC) { return aSelected.indexOf(oPC.code) !== -1; });
			var oTotals = this._summarizeProfitCenters(aPCs);
			var nMaxAssets = Math.max.apply(null, aPCs.map(function(oPC) { return Number(oPC.debtors) + Number(oPC.inventory) + Number(oPC.stores); }));
			var nMaxLiabilities = Math.max.apply(null, aPCs.map(function(oPC) { return Number(oPC.liabilities); }));
			var nMaxNwc = Math.max.apply(null, aPCs.map(function(oPC) { return Math.abs(Number(oPC.debtors) + Number(oPC.inventory) + Number(oPC.stores) - Number(oPC.liabilities)); }));
			var aRows = aPCs.map(function(oPC) {
				var nAssets = Number(oPC.debtors) + Number(oPC.inventory) + Number(oPC.stores);
				var nLiabilities = Number(oPC.liabilities);
				var nNwc = nAssets - nLiabilities;
				var nRatio = nLiabilities ? nAssets / nLiabilities : 0;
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
					shareDisplay: (oTotals.nwc ? nNwc / oTotals.nwc * 100 : 0).toFixed(1) + "%",
					ratioValue: nRatio,
					ratioDisplay: nRatio.toFixed(2),
					ratioState: nRatio < 1 ? "Warning" : "Success",
					rowType: "Active"
				};
			});
			var mSortKey = { nwc: "nwcValue", assets: "assetsValue", liabilities: "liabilitiesValue", ratio: "ratioValue" };
			if (!mSortKey[sSortBy]) { Log.warning("Unknown profit-center sort key; defaulting to NWC"); sSortBy = "nwc"; }
			aRows.sort(function(a, b) { return b[mSortKey[sSortBy] || "nwcValue"] - a[mSortKey[sSortBy] || "nwcValue"]; });
			aRows.push({
				code: "Total (" + aPCs.length + " PCs)", name: "", assetsDisplay: oTotals.assets.toFixed(2), liabilitiesDisplay: oTotals.liabilities.toFixed(2),
				nwcDisplay: oTotals.nwc.toFixed(2), assetsValue: oTotals.assets, liabilitiesValue: oTotals.liabilities, nwcValue: oTotals.nwc,
				assetsBar: 100, liabilitiesBar: 100, nwcBar: 100, shareDisplay: "100.0%",
				ratioValue: oTotals.liabilities ? oTotals.assets / oTotals.liabilities : 0, ratioDisplay: (oTotals.liabilities ? oTotals.assets / oTotals.liabilities : 0).toFixed(2),
				ratioState: "None", rowType: "Inactive", highlight: "Information", isTotal: true
			});
			return aRows;
		},

		_buildProfitCenterObservations: function() {
			var aPCs = this._getProfitCenterData().map(function(oPC) {
				var nAssets = Number(oPC.debtors) + Number(oPC.inventory) + Number(oPC.stores);
				var nLiabilities = Number(oPC.liabilities);
				return { code: oPC.code, name: oPC.name, nwc: nAssets - nLiabilities, ratio: nLiabilities ? nAssets / nLiabilities : 0 };
			});
			if (!aPCs.length) {
				return { topThreeShare: "0.0", topThreeCodes: "", lowestRatio: "0.00", lowestRatioCode: "", lowestRatioName: "", highestRatio: "0.00", highestRatioCode: "", highestRatioName: "" };
			}
			var oTotals = this._summarizeProfitCenters(this._getProfitCenterData());
			var aByNwc = aPCs.slice().sort(function(a, b) { return b.nwc - a.nwc; });
			var aByRatio = aPCs.slice().sort(function(a, b) { return a.ratio - b.ratio; });
			return {
				topThreeShare: (oTotals.nwc ? aByNwc.slice(0, 3).reduce(function(nSum, oPC) { return nSum + oPC.nwc; }, 0) / oTotals.nwc * 100 : 0).toFixed(1),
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
					var nAssets = Number(oPC.debtors) + Number(oPC.inventory) + Number(oPC.stores);
					var nLiabilities = Number(oPC.liabilities);
					var nValue;
					if (oDef.kind === "assets") { nValue = nAssets; }
					else if (oDef.kind === "liabilities") { nValue = -nLiabilities; }
					else if (oDef.kind === "nwc") { nValue = nAssets - nLiabilities; }
					else if (oDef.kind === "ratio") { nValue = nLiabilities ? nAssets / nLiabilities : 0; }
					else { nValue = Number(oPC[oDef.key]) * oDef.sign; }
					oRow[oPC.code] = oDef.kind === "ratio" ? nValue.toFixed(2) + "x" : this._formatBalance(nValue);
					if (oDef.kind !== "ratio") { nTotal += nValue; }
				}, this);
				if (oDef.kind === "ratio") { oRow.TOTAL = (oTotals.liabilities ? oTotals.assets / oTotals.liabilities : 0).toFixed(2) + "x"; }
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
			var nAmount = Number(nValue);
			if (!isFinite(nAmount)) { return "—"; }
			return nAmount < 0 ? Math.abs(nAmount).toFixed(2) + "-" : nAmount.toFixed(2);
		},

		onProfitCenterHelp: function() {
			var oModel = this.getView().getModel("dashboard");
			var aOptions = oModel.getProperty("/profitCenterOptions") || [];
			if (!this.hasCompanyData() || !aOptions.length) {
				MessageBox.information("Load a company with profit-center data before selecting profit centers.");
				return;
			}
			var aSelected = oModel.getProperty("/selectedProfitCenters") || [];
			var aAllCodes = this._getProfitCenterValueHelpData().map(function(oPC) { return oPC.code; });
			this._aProfitCenterDialogSelection = aAllCodes.filter(function(sCode) { return aSelected.indexOf(sCode) !== -1; });
			if (!this._oProfitCenterDialog) {
				this._oProfitCenterSearch = new SearchField({ placeholder: "Search profit centers", liveChange: this._filterProfitCenterHelp.bind(this) });
				this._oProfitCenterSelectAll = new CheckBox({ select: this._onProfitCenterSelectAll.bind(this) });
				this._oProfitCenterSelectAllRow = new HBox({
					alignItems: "Center",
					items: [this._oProfitCenterSelectAll, new Label({ text: "Select All", labelFor: this._oProfitCenterSelectAll.getId() })]
				}).addStyleClass("profitCenterSelectAll");
				this._oProfitCenterList = new List({
					mode: "MultiSelect",
					includeItemInSelection: true,
					noDataText: "No profit centers found for this company",
					items: {
						path: "dashboard>/profitCenterOptions",
						template: new StandardListItem({ title: "{dashboard>label}", description: "{dashboard>name}" })
					},
					selectionChange: this._onProfitCenterListSelectionChange.bind(this)
				});
				this._oProfitCenterDialog = new Dialog({
					title: "Select Profit Centers",
					contentWidth: "32rem",
					contentHeight: "28rem",
					resizable: true,
					content: [this._oProfitCenterSearch, this._oProfitCenterSelectAllRow, this._oProfitCenterList],
					beginButton: new Button({ text: "OK", type: "Emphasized", press: this._onProfitCenterHelpConfirm.bind(this) }),
					endButton: new Button({ text: "Cancel", press: function() { this._oProfitCenterDialog.close(); }.bind(this) })
				});
				this.getView().addDependent(this._oProfitCenterDialog);
			}
			this._bSelectingAllProfitCenters = true;
			this._oProfitCenterList.getItems().forEach(function(oItem) {
				var oContext = oItem.getBindingContext("dashboard");
				oItem.setSelected(!!oContext && aSelected.indexOf(oContext.getProperty("code")) !== -1);
			});
			this._bSelectingAllProfitCenters = false;
			this._oProfitCenterSelectAll.setSelected(aAllCodes.length > 0 && this._aProfitCenterDialogSelection.length === aAllCodes.length);
			this._oProfitCenterSearch.setValue("");
			this._oProfitCenterList.getBinding("items").filter([]);
			this._oProfitCenterDialog.open();
		},

		_filterProfitCenterHelp: function(oEvent) {
			var sQuery = oEvent.getParameter("newValue");
			if (sQuery === undefined) { sQuery = oEvent.getParameter("value"); }
			sQuery = (sQuery || "").trim();
			var oBinding = this._oProfitCenterList && this._oProfitCenterList.getBinding("items");
			if (!oBinding) { return; }
			oBinding.filter(sQuery ? [new Filter({
				filters: [
					new Filter("code", FilterOperator.Contains, sQuery),
					new Filter("name", FilterOperator.Contains, sQuery)
				],
				and: false
			})] : []);
		},

		_onProfitCenterSelectAll: function(oEvent) {
			var bSelectAll = oEvent.getParameter("selected");
			var aAllCodes = this._getProfitCenterValueHelpData().map(function(oPC) { return oPC.code; });
			this._aProfitCenterDialogSelection = bSelectAll ? aAllCodes.slice() : [];
			this._oProfitCenterSearch.setValue("");
			this._oProfitCenterList.getBinding("items").filter([]);
			this._bSelectingAllProfitCenters = true;
			this._oProfitCenterList.getItems().forEach(function(oItem) { oItem.setSelected(bSelectAll); });
			this._bSelectingAllProfitCenters = false;
		},

		_onProfitCenterListSelectionChange: function(oEvent) {
			if (this._bSelectingAllProfitCenters) { return; }
			var oItem = oEvent.getParameter("listItem");
			var oContext = oItem && oItem.getBindingContext("dashboard");
			var sCode = oContext && oContext.getProperty("code");
			if (!sCode) { return; }
			this._aProfitCenterDialogSelection = this._aProfitCenterDialogSelection || [];
			var iSelectedIndex = this._aProfitCenterDialogSelection.indexOf(sCode);
			if (oEvent.getParameter("selected") && iSelectedIndex === -1) { this._aProfitCenterDialogSelection.push(sCode); }
			else if (!oEvent.getParameter("selected") && iSelectedIndex !== -1) { this._aProfitCenterDialogSelection.splice(iSelectedIndex, 1); }
			var aAllCodes = this._getProfitCenterValueHelpData().map(function(oPC) { return oPC.code; });
			this._oProfitCenterSelectAll.setSelected(aAllCodes.length > 0 && this._aProfitCenterDialogSelection.length === aAllCodes.length);
		},

		_onProfitCenterHelpConfirm: function() {
			var aAllCodes = this._getProfitCenterValueHelpData().map(function(oPC) { return oPC.code; });
			var aChosenCodes = this._aProfitCenterDialogSelection || [];
			var aSelected = aAllCodes.filter(function(sCode) { return aChosenCodes.indexOf(sCode) !== -1; });
			var bAllSelected = aAllCodes.length > 0 && aSelected.length === aAllCodes.length;
			var aDisplayKeys = aSelected.slice();
			var sSelectionText = bAllSelected ? "All profit centers (" + aSelected.length + ")" : aSelected.join(", ");
			var oModel = this.getView().getModel("dashboard");
			oModel.setProperty("/selectedProfitCenterKeys", aDisplayKeys);
			oModel.setProperty("/selectedProfitCenters", aSelected);
			oModel.setProperty("/profitCenterSelectionText", sSelectionText);
			this._oDashboardController.markFiltersDirty();
			this._oProfitCenterDialog.close();
		},

		onProfitCenterSortChange: function(oEvent) {
			var oItem = oEvent.getParameter("item");
			var sSortBy = oItem ? oItem.getKey() : oEvent.getSource().getSelectedKey();
			var oModel = this.getView().getModel("dashboard");
			oModel.setProperty("/profitCenterSort", sSortBy);
			oModel.setProperty("/profitCenterComparison", this._buildProfitCenterComparison(sSortBy));
		},

		onProfitCenterRowPress: function(oEvent) {
			var oPressedItem = oEvent.getParameter("listItem");
			var oContext = oPressedItem && oPressedItem.getBindingContext("dashboard");
			var sCode = oContext && oContext.getProperty("code");
			if (sCode && sCode.indexOf("Total (") !== 0) {
				var oModel = this.getView().getModel("dashboard");
				this._oDashboardController.byId("profitCenterFilter").setValue(sCode);
				oModel.setProperty("/selectedProfitCenterKeys", [sCode]);
				oModel.setProperty("/selectedProfitCenters", [sCode]);
				oModel.setProperty("/profitCenterSelectionText", sCode);
				this._oDashboardController._clearFiltersDirty();
				oModel.setProperty("/hasData", true);
				oModel.setProperty("/noData", false);
				this.applySelection();
			}
		},

		onExportProfitCenter: function() {
			var oModel = this.getView().getModel("dashboard");
			var aSelected = oModel.getProperty("/selectedProfitCenters") || [];
			if (!aSelected.length || !oModel.getProperty("/profitCenterPositionRows").length) {
				MessageBox.information("Select one or more profit centers before exporting.");
				return;
			}
			var aPCs = this._getProfitCenterData().filter(function(oPC) { return aSelected.indexOf(oPC.code) !== -1; });
			var aRows = oModel.getProperty("/profitCenterPositionRows");
			var aColumns = [
				{ label: "No.", property: "sr", type: EdmType.String },
				{ label: "Particulars", property: "label", type: EdmType.String }
			].concat(aPCs.map(function(oPC) { return { label: oPC.code + " " + oPC.name, property: oPC.code, type: EdmType.String }; }));
			aColumns.push({ label: "Total", property: "TOTAL", type: EdmType.String });
			var oView = this._oDashboardController.getView();
			var oSpreadsheet;
			oView.setBusyIndicatorDelay(0);
			oView.setBusy(true);
			try {
				oSpreadsheet = new Spreadsheet({
					workbook: { columns: aColumns, context: { sheetName: "Profit Center Position" } },
					dataSource: aRows,
					fileName: "Working_Capital_Profit_Center.xlsx"
				});
				oSpreadsheet.build().then(function() {
					Log.info("Profit-center workbook exported for " + aSelected.length + " center(s)");
				}, function(oError) {
					Log.error("Profit-center workbook export failed", oError && oError.stack ? oError.stack : String(oError));
					MessageBox.error("The profit center workbook could not be created.");
				}).then(function() {
					if (oSpreadsheet) { oSpreadsheet.destroy(); }
					oView.setBusy(false);
				});
			} catch (oError) {
				if (oSpreadsheet) { oSpreadsheet.destroy(); }
				oView.setBusy(false);
				Log.error("Profit-center workbook export failed", oError && oError.stack ? oError.stack : String(oError));
				MessageBox.error("The profit center workbook could not be created.");
			}
		}
	});
});
