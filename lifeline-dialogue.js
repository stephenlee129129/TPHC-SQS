import {discussionChecks, phoneExample} from './scenarios.js';
import {discussionPrompt} from './training.js';

// Each prompt puts the question back into an everyday decision without adding an answer key.
const situations = [
  [/OTP|驗證碼|雙重認證|2FA|MFA/, '假設你冇開過登入畫面，但電話突然彈出提示。先分清楚係你自己發起，定係有人借你個帳戶。'],
  [/BCC|群發電郵|誤洩收件人|回覆全部/, '想像撳完「傳送」，收件人打開封信。佢會見到幾多人的資料？'],
  [/釣魚|短訊|假冒|保釋金|陌生人|APK|語氣與平時不同|奇怪彈窗/, '假設對方催你即刻做。用你本身已知嘅聯絡方法核實，睇吓件事仲講唔講得通。'],
  [/遺失.*手機|外洩事故|寄錯|勒索軟件|系統異常入侵/, '當收更同事接手，佢要即刻知道發生咗乜、涉及邊啲資料，同埋而家做到邊。'],
  [/密碼設定|更改.*密碼|設定.*密碼/, '想像其中一個帳戶嘅密碼外洩。諗吓其他帳戶會唔會一齊受影響。'],
  [/行車記錄儀|私人手機|身份證|公開生成式 AI|健康狀況及服務時段/, '當人哋問「可唔可以影低或者傳畀我」，諗清楚邊個有權睇，同埋有冇需要俾咁多。'],
  [/鎖定|離開座位|暫時放下手機|借給家人/, '就算淨係行開一陣，下一個掂到部機嘅人會見到啲乜？'],
  [/上網方法|工作手機.*下載|軟件.*系統更新/, '返到當更嗰刻，要分清楚係機構自己管理嘅渠道，定係外面提供嘅方便選擇。'],
  [/碎紙|舊紙本|便條紙|硬碟/, '文件離開你手上之後，仲有冇人可以睇到或者還原入面嘅資料？'],
  [/輪椅|扶抱|搬運|體力處理|重物|重型/, '想像你搬到一半先發現轉彎位唔夠。揀做法時，要計埋路線、同事支援同手上嘅負荷。'],
  [/顯示屏幕|螢幕|工作站|久坐|視覺疲勞/, '試吓諗一個完整更次。坐咗幾個鐘，邊個做法先有助減少一路累積嘅負荷？'],
  [/火警|不明氣體|可疑包裹|白色粉末|滲出|危險化學品/, '當現場仲有服務使用者，先比較邊個做法可以減少接觸風險，再按題目嘅要求處理。'],
  [/暴力|恐嚇|威嚇|激動/, '諗吓喺櫃檯或者家訪現場，邊個做法留到退路，亦畀下一位同事有足夠資料跟進。'],
  [/暴雨|颱風|惡劣天氣|水浸|暑熱|中暑|疲勞駕駛/, '想像其他人仍等緊你到。趕行程係一個考慮，但要睇環境變咗之後仲可唔可以安全繼續。'],
  [/絆倒|滑倒|電源線|電線|拖板|走廊/, '唔好淨係企喺自己位置睇。試想一位行動慢嘅服務使用者經過，同一個安排仲安唔安全？'],
  [/國歌|升旗|國旗|區旗/, '試想典禮完咗之後要交畀另一位同事處理。佢要分清楚現場禮儀同之後點樣處理物資。'],
  [/境外|境內|法律地位|法治|法定|法例規管|國安法.*責任|國安法.*尊重/, '如果要同新同事解釋，先對清楚題目問嘅對象、條件同適用範圍。'],
  [/傳單|宣傳單|禮物袋|捐款|租借中心|採購|承辦商|合約|研究項目/, '有人話「順手幫一幫」。先問清楚係邊個嘅工作、用咩授權、事後有冇資料可交代。'],
  [/投訴|意見書|批評|煽動意圖/, '假設長者只係想反映服務質素。先聽清楚佢實際講咗咩，再對照題目問嘅行為同條件。'],
];

export function situationFor(question) {
  const matched = situations.find(([pattern]) => pattern.test(question.question));
  return matched?.[1];
}

export function lifelineExample(question, role) {
  const example = phoneExample(role, question);
  if (example) return concise(example, 92);
  return situationFor(question) ?? discussionPrompt(question) ?? discussionChecks[question.number - 1];
}

export function concise(text, limit = 78) {
  const line = text.trim().replace(/\s+/g, ' ');
  if (line.length <= limit) return line;
  const sentence = line.match(/^.{22,}?[。！？；](?!\s*$)/u)?.[0];
  if (sentence && sentence.length <= limit) return sentence;
  const phrase = line.slice(0, limit).match(/^.{28,}[，、；：:]/u)?.[0];
  return (phrase ? phrase.slice(0, -1) : line.slice(0, limit)) + '…';
}
