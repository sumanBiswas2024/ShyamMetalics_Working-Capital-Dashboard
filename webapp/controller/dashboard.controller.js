sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/m/MessageToast",
	"sap/m/MessageBox",
	"sap/m/SelectDialog",
	"sap/m/StandardListItem",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/viz/ui5/controls/Popover",
	"Z_Working_Capital_Shyam_Metalics/model/mockData",
	"sap/ui/core/ResizeHandler",
	"sap/base/Log"
	], function(Controller, JSONModel, MessageToast, MessageBox, SelectDialog, StandardListItem, Filter, FilterOperator, VizPopover, MockData, ResizeHandler, Log) {
	"use strict";

	return Controller.extend("Z_Working_Capital_Shyam_Metalics.controller.dashboard", {
		onInit: function() {
			this._oData = MockData;
			var oInitialData = Object.assign({}, this._oData);
			oInitialData.companyCodeValueHelp = this._getValueHelpEntitySet("CompanyCodeValueHelp");
			oInitialData.companyCodeInput = "";
			oInitialData.profitCenterSelectionText = "";
			oInitialData.scenario = "company";
			oInitialData.isCompanyScenario = true;
			oInitialData.isProfitCenterScenario = false;
			oInitialData.hasData = false;
			oInitialData.noData = false;
			oInitialData.noDataScenarioOnly = false;
			oInitialData.filtersDirty = false;
			oInitialData.companyCodeValue = "";
			oInitialData.emptyStateText = "Enter Company Code and the Posting Date range above, then press Go to view the report.";
			var oDashboardModel = new JSONModel(oInitialData);
			oDashboardModel.setProperty("/bridgeSvg", this._buildBridgeSvg());
			this.getView().setModel(oDashboardModel, "dashboard");
			this.byId("profitCenterScenarioView").getController().initialize(this._oData, this);
			this._applyScenarioKpis();
		},

		_getValueHelpEntitySet: function(sName) {
			var aRecords = this._oData && this._oData.entitySets && this._oData.entitySets[sName];
			return Array.isArray(aRecords) ? aRecords.slice() : [];
		},

		_getTotalRecord: function(sCompanyCode) {
			var aTotals = this._oData && this._oData.entitySets && this._oData.entitySets.TotalWorkingCapital;
			if (!Array.isArray(aTotals)) { return null; }
			var aMatches = aTotals.filter(function(oRecord) {
				return oRecord && oRecord.companyCode === sCompanyCode;
			});
			if (aMatches.length > 1) {
				Log.error("Multiple total working-capital records found for company " + sCompanyCode);
				return null;
			}
			return aMatches[0] || null;
		},

		_isValidAmountRecord: function(oRecord, aFields) {
			return !!oRecord && aFields.every(function(sField) {
				var vValue = oRecord[sField];
				return (typeof vValue === "number" && isFinite(vValue)) ||
					(typeof vValue === "string" && vValue.trim() !== "" && isFinite(Number(vValue)));
			});
		},

		_setNoDataState: function(sMessage, bProfitCenterOnly) {
			var oModel = this.getView().getModel("dashboard");
			oModel.setProperty("/hasData", false);
			oModel.setProperty("/noData", true);
			oModel.setProperty("/noDataScenarioOnly", !!bProfitCenterOnly);
			oModel.setProperty("/filtersDirty", false);
			this._setReportBlur(false);
			oModel.setProperty("/emptyStateText", sMessage);
		},

		_setReportBlur: function(bBlurred) {
			["kpiRow", "companyScenarioView", "profitCenterScenarioView"].forEach(function(sId) {
				var oControl = this.byId(sId);
				if (!oControl) { return; }
				if (bBlurred) { oControl.addStyleClass("staleReport"); }
				else { oControl.removeStyleClass("staleReport"); }
			}, this);
			var oEmptyState = this.byId("reportEmptyState");
			if (oEmptyState) {
				if (bBlurred) { oEmptyState.addStyleClass("refreshRequired"); }
				else { oEmptyState.removeStyleClass("refreshRequired"); }
			}
		},

		markFiltersDirty: function() {
			var oModel = this.getView().getModel("dashboard");
			oModel.setProperty("/filtersDirty", true);
			oModel.setProperty("/noData", false);
			oModel.setProperty("/noDataScenarioOnly", false);
			oModel.setProperty("/emptyStateText", "Filter values changed. Press Go to fetch and display the report.");
			this._setReportBlur(true);
		},

		_clearFiltersDirty: function() {
			this.getView().getModel("dashboard").setProperty("/filtersDirty", false);
			this._setReportBlur(false);
		},

		onProfitCenterHelp: function() {
			this.byId("profitCenterScenarioView").getController().onProfitCenterHelp();
		},

		onFilterInputChange: function() {
			this.markFiltersDirty();
		},

		_applyScenarioKpis: function() {
			var oModel = this.getView().getModel("dashboard");
			if (oModel.getProperty("/scenario") === "profitCenter") {
				this.byId("profitCenterScenarioView").getController().applySelection();
				return;
			}
			var oTotals = this._getTotalRecord(oModel.getProperty("/companyCodeValue"));
			if (!this._isValidAmountRecord(oTotals, ["assets", "liabilities", "nwc", "ratio", "debtors", "debtorShare"])) {
				oModel.setProperty("/assets", "0.00");
				oModel.setProperty("/liabilities", "0.00");
				oModel.setProperty("/nwc", "0.00");
				oModel.setProperty("/ratio", "0.00");
				oModel.setProperty("/debtors", "0.00");
				oModel.setProperty("/debtorShare", "0.0");
				return;
			}
			oModel.setProperty("/assets", Number(oTotals.assets).toFixed(2));
			oModel.setProperty("/liabilities", Number(oTotals.liabilities).toFixed(2));
			oModel.setProperty("/nwc", Number(oTotals.nwc).toFixed(2));
			oModel.setProperty("/ratio", Number(oTotals.ratio).toFixed(2));
			oModel.setProperty("/debtors", Number(oTotals.debtors).toFixed(2));
			oModel.setProperty("/debtorShare", Number(oTotals.debtorShare).toFixed(1));
		},

		onScenarioChange: function(oEvent) {
			var oItem = oEvent.getParameter("item");
			var sScenario = oItem ? oItem.getKey() : oEvent.getSource().getSelectedKey();
			var oModel = this.getView().getModel("dashboard");
			oModel.setProperty("/scenario", sScenario);
			oModel.setProperty("/isCompanyScenario", sScenario === "company");
			oModel.setProperty("/isProfitCenterScenario", sScenario === "profitCenter");
			if (sScenario === "company" && oModel.getProperty("/noDataScenarioOnly") && !oModel.getProperty("/filtersDirty") && oModel.getProperty("/companyCodeValue")) {
				var oCompanyTotal = this._getTotalRecord(oModel.getProperty("/companyCodeValue"));
				if (this._isValidAmountRecord(oCompanyTotal, ["assets", "liabilities", "nwc", "ratio", "debtors", "debtorShare"])) {
					oModel.setProperty("/noData", false);
					oModel.setProperty("/noDataScenarioOnly", false);
					oModel.setProperty("/hasData", true);
				}
			}
			if (sScenario === "profitCenter") {
				var oProfitCenterController = this.byId("profitCenterScenarioView").getController();
				if (oModel.getProperty("/hasData") && !oProfitCenterController.hasCompanyData()) {
					this._setNoDataState("No profit-center data is available for the selected company and date range.", true);
				}
			}
			this._applyScenarioKpis();
		},

		_buildBridgeSvg: function(nSvgHeight) {
			var d = this._oData;
			var aSteps = [{
				label: ["Debtors"],
				amount: parseFloat(d.debtors),
				kind: "delta"
			}, {
				label: ["Inventory", "(RM+FG+BP)"],
				amount: parseFloat(d.inventory),
				kind: "delta"
			}, {
				label: ["Inventory", "(Stores)"],
				amount: parseFloat(d.stores),
				kind: "delta"
			}, {
				label: ["Current Assets", "(Net)"],
				amount: parseFloat(d.assets),
				kind: "total"
			}, {
				label: ["Creditors"],
				amount: -parseFloat(d.creditors),
				kind: "delta"
			}, {
				label: ["Advance to", "Creditor"],
				amount: -parseFloat(d.advance),
				kind: "delta"
			}, {
				label: ["LC Creditors", "(Import)"],
				amount: -parseFloat(d.lcImport),
				kind: "delta"
			}, {
				label: ["LC Creditors", "(Domestic)"],
				amount: -parseFloat(d.lcDomestic),
				kind: "delta"
			}, {
				label: ["A. Treds", "(MSME Bill Disc.)"],
				amount: -parseFloat(d.treds),
				kind: "delta"
			}, {
				label: ["WCDL"],
				amount: -parseFloat(d.wcdl),
				kind: "delta"
			}, {
				label: ["CC A/c"],
				amount: -parseFloat(d.ccAccount),
				kind: "delta"
			}, {
				label: ["Net Working", "Capital"],
				amount: parseFloat(d.nwc),
				kind: "total"
			}];
			var nWidth = 1200,
				nHeight = nSvgHeight || 560,
				nTop = 40,
				nPlotHeight = nHeight - 170;
			var nMin = -110,
				nMax = 140,
				nLeft = 65,
				nStep = 92,
				nBarWidth = 48;
			var y = function(nValue) {
				return nTop + (nMax - nValue) * nPlotHeight / (nMax - nMin);
			};
			var f = function(nValue) {
				return Math.abs(nValue).toFixed(2);
			};
			var aParts = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 ' + nHeight +
				'" width="100%" height="100%" role="img" aria-label="Working capital bridge in Crores">'
			];
			aParts.push(
				'<style>.wc-axis{font:12px Arial,sans-serif;fill:#526176}.wc-value{font:600 12px Arial,sans-serif;fill:#172b45}.wc-label{font:11px Arial,sans-serif;fill:#26374d}.wc-grid{stroke:#dce3eb;stroke-width:1}.wc-connector{stroke:#8795a7;stroke-width:1.5;stroke-dasharray:4 3}</style>'
			);
			[-100, -50, 0, 50, 100].forEach(function(nTick) {
				var nY = y(nTick);
				aParts.push('<line class="wc-grid" x1="' + nLeft + '" y1="' + nY + '" x2="1185" y2="' + nY + '"/><text class="wc-axis" x="' + (
					nLeft - 10) + '" y="' + (nY + 4) + '" text-anchor="end">' + nTick + '</text>');
			});
			aParts.push('<text class="wc-axis" x="18" y="24">Crores</text>');
			var nCumulative = 0;
			aSteps.forEach(function(oStep, i) {
				var nX = nLeft + 14 + i * nStep;
				var nStart = oStep.kind === "total" ? 0 : nCumulative;
				var nEnd = oStep.kind === "total" ? oStep.amount : nCumulative + oStep.amount;
				var nTopY = y(Math.max(nStart, nEnd));
				var nBottomY = y(Math.min(nStart, nEnd));
				var sColor = oStep.kind === "total" ? (i === aSteps.length - 1 ? "#315b8f" : "#276b32") : (oStep.amount >= 0 ? (i === 0 ?
					"#388e3c" : "#3183d8") : "#ef6b21");
				if (i > 0) {
					var nPrevX = nLeft + 14 + (i - 1) * nStep + nBarWidth;
					aParts.push('<line class="wc-connector" x1="' + nPrevX + '" y1="' + y(nCumulative) + '" x2="' + nX + '" y2="' + y(nCumulative) +
						'"/>');
				}
				aParts.push('<rect x="' + nX + '" y="' + nTopY + '" width="' + nBarWidth + '" height="' + Math.max(3, nBottomY - nTopY) +
					'" rx="2" fill="' + sColor + '"/>');
				var sValue = oStep.amount < 0 ? '(' + f(oStep.amount) + ')' : f(oStep.amount);
				aParts.push('<text class="wc-value" x="' + (nX + nBarWidth / 2) + '" y="' + Math.max(18, nTopY - 7) + '" text-anchor="middle">' +
					sValue + '</text>');
				oStep.label.forEach(function(sLine, nLine) {
					aParts.push('<text class="wc-label" x="' + (nX + nBarWidth / 2) + '" y="' + (nTop + nPlotHeight + 35 + nLine * 15) +
						'" text-anchor="middle">' + sLine + '</text>');
				});
				nCumulative = oStep.kind === "total" ? oStep.amount : nEnd;
			});
			aParts.push('<text class="wc-axis" x="' + (nWidth - 18) + '" y="' + (nHeight - 6) +
				'" text-anchor="end">Working capital bridge</text></svg>');
			return aParts.join("");
		},

		onAfterRendering: function() {
			if (this._chartsConfigured) {
				return;
			}
			this._chartsConfigured = true;
			// layout only: let the bridge graph fill the height of its card
			var oBody = this.getView().$().find(".dashboardBody")[0];
			if (oBody) {
				this._sResizeId = ResizeHandler.register(oBody, this._fitBridge.bind(this));
			}
			setTimeout(this._fitBridge.bind(this), 300);
			this._aChartSettings = [{
				id: "comparisonChart",
				palette: ["#398e32", "#f97316"]
			}, {
				id: "assetChart",
				palette: ["#388e2f", "#347fe0", "#f5b400"]
			}, {
				id: "liabilityChart",
				palette: ["#347fe0", "#f97316", "#378d32", "#eab308", "#8b5fc0", "#13a0aa", "#ec5a88"]
			}];
			this._mPopovers = {};
			// the charts are only rendered once data is shown (after Go), so configure each one whenever it renders
			this._aChartSettings.forEach(function(oSetting) {
				var oChart = this.byId(oSetting.id);
				if (oChart) {
					oChart.addEventDelegate({
						onAfterRendering: function() {
							setTimeout(this._configureChart.bind(this, oSetting), 0);
						}.bind(this)
					});
					this._configureChart(oSetting);
				}
			}, this);
		},

		_configureChart: function(oSetting) {
			var oChart = this.byId(oSetting.id);
			if (!oChart || !oChart.getDomRef()) {
				return;
			}
			var bDonut = oSetting.id === "assetChart" || oSetting.id === "liabilityChart";
			var oPlotArea = {
				dataLabel: bDonut ? {
					visible: true,
					type: "percentage",
					hideWhenOverlap: false
				} : {
					visible: true,
					type: "value",
					hideWhenOverlap: false,
					formatString: "#,##0.00"
				},
				colorPalette: oSetting.palette
			};
			oChart.setVizProperties({
				title: {
					visible: false
				},
				legend: {
					visible: false
				},
				plotArea: oPlotArea,
				valueAxis: {
					title: {
						visible: false
					},
					label: {
						visible: true,
						formatString: "#,##0"
					}
				},
				categoryAxis: {
					title: {
						visible: false
					},
					label: {
						visible: true,
						hideWhenOverlap: false,
						style: {
							fontSize: "12px"
						}
					}
				}
			});
			if (bDonut) {
				oChart.setVizScales([{
					feed: "color",
					palette: oSetting.palette
				}]);
			}
			var sUid = oChart.getVizUid();
			var oEntry = this._mPopovers[oSetting.id];
			if (sUid && (!oEntry || oEntry.uid !== sUid)) {
				if (oEntry) {
					oEntry.popover.destroy();
				}
				var oPopover = new VizPopover();
				oPopover.connect(sUid);
				this.getView().addDependent(oPopover);
				this._mPopovers[oSetting.id] = {
					uid: sUid,
					popover: oPopover
				};
			}
		},

		_fitBridge: function() {
			var oEl = this.getView().$().find(".bridgePlot")[0];
			if (!oEl || !oEl.clientWidth || !oEl.clientHeight) {
				return;
			}
			var nHeight = Math.max(420, Math.round(1200 * oEl.clientHeight / oEl.clientWidth));
			if (nHeight === this._nBridgeHeight) {
				return;
			}
			this._nBridgeHeight = nHeight;
			this.getView().getModel("dashboard").setProperty("/bridgeSvg", this._buildBridgeSvg(nHeight));
		},

		onExit: function() {
			if (this._sResizeId) {
				ResizeHandler.deregister(this._sResizeId);
			}
		},

		onGo: function() {
			var sCompany = this.byId("companyCode").getValue().trim();
			var oCompanyField = this.byId("companyCode");
			var oFromField = this.byId("dateFrom");
			var oToField = this.byId("dateTo");
			var sFrom = oFromField.getValue().trim();
			var sTo = oToField.getValue().trim();
			var oFrom = oFromField.getDateValue();
			var oTo = oToField.getDateValue();
			var aMissing = [];
			var bCompanyFormatValid = /^\d{4}$/.test(sCompany);
			var aCompanies = this._getValueHelpEntitySet("CompanyCodeValueHelp");
			var bCompanyKnown = aCompanies.some(function(oCompany) { return oCompany && oCompany.code === sCompany; });
			if (!bCompanyFormatValid || !bCompanyKnown) {
				aMissing.push("Company Code");
				var sCompanyError = !sCompany ? "Company code is required" : (!bCompanyFormatValid ? "Enter a 4-digit company code" : "Choose a company code from the available list");
				oCompanyField.setValueState("Error").setValueStateText(sCompanyError);
			} else {
				oCompanyField.setValueState("None").setValueStateText("");
			}
			var bFromValid = /^\d{2}\.\d{2}\.\d{4}$/.test(sFrom) && oFrom instanceof Date && isFinite(oFrom.getTime()) && this._formatDate(oFrom) === sFrom;
			var bToValid = /^\d{2}\.\d{2}\.\d{4}$/.test(sTo) && oTo instanceof Date && isFinite(oTo.getTime()) && this._formatDate(oTo) === sTo;
			if (!bFromValid) {
				aMissing.push("Posting Date From");
				oFromField.setValueState("Error").setValueStateText(!sFrom ? "Posting Date From is required" : "Enter a valid date in DD.MM.YYYY format");
			} else {
				oFromField.setValueState("None").setValueStateText("");
			}
			if (!bToValid) {
				aMissing.push("Posting Date To");
				oToField.setValueState("Error").setValueStateText(!sTo ? "Posting Date To is required" : "Enter a valid date in DD.MM.YYYY format");
			} else {
				oToField.setValueState("None").setValueStateText("");
			}
			if (aMissing.length) {
				Log.warning("Working capital report filters failed validation: " + aMissing.join(", "));
				MessageBox.error("Enter the required filters: " + aMissing.join(", ") + ".");
				return;
			}
			if (oFrom > oTo) {
				oToField.setValueState("Error").setValueStateText("Posting Date To must be on or after Posting Date From");
				Log.warning("Working capital report filters failed validation: invalid posting-date range");
				MessageBox.error("Posting Date To must be on or after Posting Date From.");
				return;
			}
			var oView = this.getView();
			var oModel = oView.getModel("dashboard");
			if (oView.getBusy()) { return; }
			oView.setBusyIndicatorDelay(0);
			oView.setBusy(true);
			setTimeout(function() {
				try {
					oModel.setProperty("/companyCodeValue", sCompany);
					oModel.setProperty("/hasData", false);
					oModel.setProperty("/noData", false);
					var oProfitCenterController = this.byId("profitCenterScenarioView").getController();
					oProfitCenterController.setCompanyCode(sCompany);
					var oTotal = this._getTotalRecord(sCompany);
					if (!oTotal) {
						this._setNoDataState("No working-capital data was found for company " + sCompany + " in the selected date range.");
						Log.info("Working capital report returned no total records for company " + sCompany);
						return;
					}
					if (!this._isValidAmountRecord(oTotal, ["assets", "liabilities", "nwc", "ratio", "debtors", "debtorShare"])) {
						throw new Error("The total working-capital entity contains missing or non-numeric required fields.");
					}
					if (oTotal.asOf) {
						var aAsOfParts = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(oTotal.asOf);
						var oAsOf = aAsOfParts ? new Date(Number(aAsOfParts[3]), Number(aAsOfParts[2]) - 1, Number(aAsOfParts[1])) : null;
						if (!oAsOf || !isFinite(oAsOf.getTime()) || this._formatDate(oAsOf) !== oTotal.asOf) {
							throw new Error("The total working-capital entity contains an invalid as-of date.");
						}
						if (oAsOf < oFrom || oAsOf > oTo) {
							this._setNoDataState("No working-capital snapshot falls within the selected posting-date range. The available snapshot is as of " + oTotal.asOf + ".");
							Log.info("Working capital report date range did not include snapshot " + oTotal.asOf + " for company " + sCompany);
							return;
						}
					}
					if (oModel.getProperty("/scenario") === "profitCenter" && !oProfitCenterController.hasCompanyData()) {
						this._setNoDataState("No profit-center data was found for company " + sCompany + " in the selected date range.", true);
						Log.info("Working capital report returned no profit-center records for company " + sCompany);
						return;
					}
					oModel.setProperty("/companyCodeValue", sCompany);
					oModel.setProperty("/asOf", this._formatDate(oTo));
					oModel.setProperty("/noData", false);
					oModel.setProperty("/noDataScenarioOnly", false);
					oModel.setProperty("/hasData", true);
					this._clearFiltersDirty();
					this._applyScenarioKpis();
					Log.info("Working capital report loaded for company " + sCompany + " from " + sFrom + " to " + sTo);
					MessageToast.show(oModel.getProperty("/scenario") === "profitCenter" ? "Profit center view updated for " + sCompany + "." :
						"Working capital data loaded for company " + sCompany + ".");
				} catch (oError) {
					this._setNoDataState("The report data could not be loaded. Check the service response and try again.");
					Log.error("Failed to load working-capital report", oError && oError.stack ? oError.stack : String(oError));
					MessageBox.error("The working-capital report could not be loaded. Please try again.");
				} finally {
					oView.setBusy(false);
				}
			}.bind(this), 250);
		},

		onReset: function() {
			this._clearFiltersDirty();
			this.byId("profitCenterScenarioView").getController().setCompanyCode("");
			this.byId("companyCode").setValue("").setValueState("None");
			this.byId("dateFrom").setDateValue(null).setValueState("None");
			this.byId("dateTo").setDateValue(null).setValueState("None");
			this.byId("profitCenterFilter").setValue("");
			this.getView().getModel("dashboard").setProperty("/selectedProfitCenterKeys", []);
			this.getView().getModel("dashboard").setProperty("/selectedProfitCenters", []);
			this.getView().getModel("dashboard").setProperty("/companyCodeValue", "");
			this.getView().getModel("dashboard").setProperty("/companyCodeInput", "");
			this.getView().getModel("dashboard").setProperty("/profitCenterSelectionText", "");
			this.getView().getModel("dashboard").setProperty("/noData", false);
			this.getView().getModel("dashboard").setProperty("/noDataScenarioOnly", false);
			this.getView().getModel("dashboard").setProperty("/emptyStateText", "Enter Company Code and the Posting Date range above, then press Go to view the report.");
			this.getView().getModel("dashboard").setProperty("/asOf", "");
			this._applyScenarioKpis();
			this.getView().getModel("dashboard").setProperty("/hasData", false);
			MessageToast.show("Filters cleared. Enter company code and posting date range to continue.");
		},

		onCompanyHelp: function() {
			var aCompanies = this.getView().getModel("dashboard").getProperty("/companyCodeValueHelp") || [];
			if (!aCompanies.length) {
				MessageBox.information("No company codes are available.");
				return;
			}
			if (!this._oCompanyCodeDialog) {
				this._oCompanyCodeDialog = new SelectDialog({
					title: "Select Company Code",
					noDataText: "No company codes found",
					rememberSelections: false,
					items: {
						path: "dashboard>/companyCodeValueHelp",
						template: new StandardListItem({
							title: "{dashboard>code}",
							description: "{dashboard>name}"
						})
					},
					search: this._filterCompanyCodeHelp.bind(this),
					liveChange: this._filterCompanyCodeHelp.bind(this),
					confirm: function(oEvent) {
						var oItem = oEvent.getParameter("selectedItem");
						var oContext = oItem && oItem.getBindingContext("dashboard");
						var sCode = oContext && oContext.getProperty("code");
						if (sCode) {
							var oInput = this.byId("companyCode");
							var bChanged = oInput.getValue() !== sCode;
							oInput.setValue(sCode).setValueState("None").setValueStateText("");
							this.getView().getModel("dashboard").setProperty("/companyCodeInput", sCode);
							if (bChanged) { this.markFiltersDirty(); }
						}
					}.bind(this)
				});
				this.getView().addDependent(this._oCompanyCodeDialog);
			}
			this._oCompanyCodeDialog.getBinding("items").filter([]);
			this._oCompanyCodeDialog.open();
		},

		_filterCompanyCodeHelp: function(oEvent) {
			var sQuery = oEvent.getParameter("value") || "";
			var oBinding = oEvent.getSource().getBinding("items");
			if (!oBinding) { return; }
			oBinding.filter(sQuery ? [new Filter({
				filters: [
					new Filter("code", FilterOperator.Contains, sQuery),
					new Filter("name", FilterOperator.Contains, sQuery)
				],
				and: false
			})] : []);
		},

		_formatDate: function(oDate) {
			var pad = function(n) {
				return n < 10 ? "0" + n : n;
			};
			return pad(oDate.getDate()) + "." + pad(oDate.getMonth() + 1) + "." + oDate.getFullYear();
		}
	});
});
