(() => {
  const rules = Object.freeze({ version: 5, lastCampaignStage: 21, currencyLimit: 1e9, bannerTicketLimit: 99999, bannerPity: 100, bannerEarlySkinChance: 1 });
  if (typeof module !== 'undefined' && module.exports) module.exports = rules;
  else window.SAVE_RULES = rules;
})();
