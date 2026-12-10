# Free-hat mini-cart: Figma code reference

Read on 7 Dec 2026 with the Figma connector (`get_design_context`), file `2JmJZntpEWKt4VPOZQ1ui5`.
Figma writes this as React + Tailwind. It is a reference for exact values only: the build follows
the Rebuy templates and `src/rebuy.css`. Asset links were temporary (7 days), so they are cut out.
Pictures of each node, 1:1: `free-hat-*.png` in this folder. Spec: `audit/page-spec-mini-cart-free-hat.md`.

## Step 1 bar (Sylvain), frame 207:427 (`207:572`)

```jsx
const assetPathPrefix = "<temporary Figma asset link, removed>";
const imgHatImage = `${assetPathPrefix}/ad56e.png`;

export default function CartMilestoneFreeHat() {
  return (
    <div className="bg-[#f2f4f7] content-stretch flex flex-col gap-[10px] items-start p-[16px] relative rounded-[4px] size-full" data-node-id="207:572" data-name="Cart Milestone / Free Hat">
      <div className="[word-break:break-word] content-stretch flex items-center justify-between leading-[normal] not-italic overflow-clip relative shrink-0 text-[14px] w-full whitespace-nowrap" data-node-id="207:586" data-name="Header">
        <p className="font-['DIN_Next_LT_Pro:Medium'] relative shrink-0 text-black" data-node-id="207:587">
          Spend $150, get a FREE Hat
        </p>
        <p className="font-['DIN_Next_LT_Pro:Bold'] relative shrink-0 text-[#ed773b]" data-node-id="207:588">
          $90 away
        </p>
      </div>
      <div className="bg-[#e5e5e5] h-[6px] overflow-clip relative rounded-[3px] shrink-0 w-[311px]" data-node-id="207:589" data-name="Progress track">
        <div className="absolute bg-[#ed773b] h-[6px] left-0 rounded-[3px] top-0 w-[186.6px]" data-node-id="207:590" data-name="Progress fill" />
      </div>
      <div className="content-stretch flex gap-[12px] items-center overflow-clip pt-[4px] relative shrink-0 w-full" data-node-id="207:579" data-name="Gift offer">
        <div className="relative rounded-[4px] shrink-0 size-[56px]" data-node-id="207:580" data-name="Hat image">
          <div className="absolute inset-0 mix-blend-darken overflow-hidden pointer-events-none rounded-[4px]">
            <img alt="" className="absolute h-[111.11%] left-[-19.44%] max-w-none top-[-5.56%] w-[138.89%]" src={imgHatImage} />
          </div>
        </div>
        <div className="[word-break:break-word] content-stretch flex flex-[1_0_0] flex-col gap-[4px] items-start leading-[normal] min-w-px not-italic overflow-clip relative text-[14px] text-black whitespace-nowrap" data-node-id="207:581" data-name="Gift info">
          <p className="font-['DIN_Next_LT_Pro:Bold'] relative shrink-0" data-node-id="207:582">
            Orange Camo Trucker Hat
          </p>
          <p className="font-['DIN_Next_LT_Pro:Regular'] relative shrink-0" data-node-id="207:583">
            $35
          </p>
        </div>
      </div>
    </div>
  );
}
```

## Unlocked bar, frame 2 (`198:151`)

```jsx
const assetPathPrefix = "<temporary Figma asset link, removed>";
const imgHatImage = `${assetPathPrefix}/ad56e.png`;

export default function CartMilestoneFreeHat() {
  return (
    <div className="bg-[#f2f4f7] content-stretch flex flex-col gap-[10px] items-start p-[16px] relative rounded-[4px] size-full" data-node-id="198:151" data-name="Cart Milestone / Free Hat">
      <div className="[word-break:break-word] content-stretch flex items-center justify-between leading-[normal] not-italic overflow-clip relative shrink-0 text-[14px] w-full whitespace-nowrap" data-node-id="I198:151;184:11" data-name="Header">
        <p className="font-['DIN_Next_LT_Pro:Medium'] relative shrink-0 text-black" data-node-id="I198:151;184:12">
          You unlocked a FREE Trucker Hat!
        </p>
        <p className="font-['Barlow:SemiBold'] relative shrink-0 text-[#ed773b]" data-node-id="I198:151;184:13">
          Unlocked
        </p>
      </div>
      <div className="bg-[#ed773b] h-[6px] overflow-clip relative rounded-[3px] shrink-0 w-full" data-node-id="I198:151;184:14" data-name="Progress track">
        <div className="absolute bg-[#ed773b] h-[6px] left-0 rounded-[3px] top-0 w-[311px]" data-node-id="I198:151;184:15" data-name="Progress fill" />
      </div>
      <div className="content-stretch flex gap-[12px] items-center overflow-clip pt-[4px] relative shrink-0 w-full" data-node-id="I198:151;184:16" data-name="Gift offer">
        <div className="relative rounded-[4px] shrink-0 size-[56px]" data-node-id="I198:151;184:17" data-name="Hat image">
          <div className="absolute inset-0 mix-blend-darken overflow-hidden pointer-events-none rounded-[4px]">
            <img alt="" className="absolute h-[111.11%] left-[-19.44%] max-w-none top-[-5.56%] w-[138.89%]" src={imgHatImage} />
          </div>
        </div>
        <div className="[word-break:break-word] content-stretch flex flex-[1_0_0] flex-col gap-[4px] items-start min-w-px not-italic overflow-clip relative text-[14px]" data-node-id="I198:151;184:18" data-name="Gift info">
          <p className="font-['DIN_Next_LT_Pro:Bold'] leading-[normal] relative shrink-0 text-black whitespace-nowrap" data-node-id="I198:151;184:19">
            Orange Camo Trucker Hat
          </p>
          <p className="font-['Barlow:Bold'] leading-[0] relative shrink-0 text-[#ed773b] whitespace-pre" data-node-id="I198:151;184:20">
            <span className="font-['DIN_Next_LT_Pro:Bold'] leading-[normal]">{`FREE  `}</span>
            <span className="[text-decoration-skip-ink:none] [text-underline-position:from-font] decoration-from-font decoration-solid font-['DIN_Next_LT_Pro:Regular'] leading-[normal] line-through text-[#a2a2a2]">$35</span>
          </p>
        </div>
        <div className="bg-white border border-[#dee2e9] border-solid content-stretch flex items-start overflow-clip px-[13px] py-[9px] relative rounded-[2px] shrink-0" data-node-id="I198:151;184:21" data-name="Add gift button">
          <p className="[word-break:break-word] font-['DIN_Next_LT_Pro:Bold'] leading-[normal] not-italic relative shrink-0 text-[#ed773b] text-[13px] whitespace-nowrap" data-node-id="I198:151;184:22">
            + ADD
          </p>
        </div>
      </div>
    </div>
  );
}
```

## Added bar, frame 3 (`198:269`)

```jsx
export default function CartMilestoneFreeHat() {
  return (
    <div className="bg-[#f2f4f7] content-stretch flex flex-col gap-[10px] items-start p-[16px] relative rounded-[4px] size-full" data-node-id="198:269" data-name="Cart Milestone / Free Hat">
      <div className="[word-break:break-word] content-stretch flex font-['DIN_Next_LT_Pro:Medium'] items-center justify-between leading-[normal] not-italic overflow-clip relative shrink-0 text-[14px] w-full whitespace-nowrap" data-node-id="I198:269;184:25" data-name="Header">
        <p className="relative shrink-0 text-black" data-node-id="I198:269;184:26">
          FREE Hat added to your cart
        </p>
        <p className="relative shrink-0 text-[#ed773b]" data-node-id="I198:269;184:27">
          Added
        </p>
      </div>
      <div className="bg-[#ed773b] h-[6px] overflow-clip relative rounded-[3px] shrink-0 w-full" data-node-id="I198:269;184:28" data-name="Progress track">
        <div className="absolute bg-[#ed773b] h-[6px] left-0 rounded-[3px] top-0 w-[311px]" data-node-id="I198:269;184:29" data-name="Progress fill" />
      </div>
    </div>
  );
}
```

## Free hat cart line, frame 3 (`198:288`)

```jsx
const assetPathPrefix = "<temporary Figma asset link, removed>";
const imgImage = `${assetPathPrefix}/ad56e.png`;

export default function Frame299() {
  return (
    <div className="content-stretch flex items-center justify-between relative size-full" data-node-id="198:288">
      <div className="h-[97px] relative rounded-[4px] shrink-0 w-[121px]" data-node-id="198:289" data-name="image">
        <img alt="" className="absolute inset-0 max-w-none object-contain pointer-events-none rounded-[4px] size-full" src={imgImage} />
      </div>
      <div className="content-stretch flex flex-col gap-[8px] items-start relative shrink-0 w-[207px]" data-node-id="198:290">
        <div className="[word-break:break-word] content-stretch flex flex-col font-['Barlow:Medium'] gap-[4px] items-start not-italic relative shrink-0 w-full" data-node-id="198:291">
          <p className="leading-[normal] relative shrink-0 text-[#ed773b] text-[12px] w-full" data-node-id="198:292">
            FREE GIFT
          </p>
          <p className="leading-none relative shrink-0 text-[14px] text-black w-full" data-node-id="198:293">
            Orange Camo Trucker Hat
          </p>
        </div>
        <div className="content-stretch flex items-center justify-between relative shrink-0 w-full" data-node-id="198:294">
          <p className="[word-break:break-word] font-['Barlow:Regular'] leading-[0] not-italic relative shrink-0 text-[#30333d] text-[14px] whitespace-pre" data-node-id="198:295">
            <span className="font-['Barlow:Bold'] leading-none text-[#ed773b]">{`FREE  `}</span>
            <span className="[text-decoration-skip-ink:none] [text-underline-position:from-font] decoration-from-font decoration-solid leading-none line-through text-[#a2a2a2]">$35</span>
          </p>
        </div>
      </div>
    </div>
  );
}
```

## Total row, frame 3 (`198:369`)

```jsx
const assetPathPrefix = "<temporary Figma asset link, removed>";
const imgFrame = `${assetPathPrefix}/a937f.svg`;

export default function Frame337() {
  return (
    <div className="content-stretch flex items-center justify-between relative size-full" data-node-id="198:369">
      <div className="content-stretch flex items-center relative shrink-0" data-node-id="198:370">
        <div className="[word-break:break-word] flex flex-col font-['DIN_Next_LT_Pro:Regular'] justify-center leading-[0] not-italic relative shrink-0 text-[14px] text-black whitespace-nowrap" data-node-id="198:371">
          <p className="leading-[14px]">Total :</p>
        </div>
      </div>
      <div className="content-stretch flex gap-[8px] items-center relative shrink-0" data-node-id="198:372">
        <div className="bg-[#f2f4f7] h-[24px] relative shrink-0 w-[118px]" data-node-id="198:373">
          <div className="absolute left-[10px] size-[12px] top-[6px]" data-node-id="198:374" data-name="Frame">
            <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgFrame} />
          </div>
          <div className="-translate-y-1/2 [word-break:break-word] absolute flex flex-col font-['DIN_Next_LT_Pro:Regular'] justify-center leading-[0] left-[26px] not-italic text-[11px] text-black top-[12px] whitespace-nowrap" data-node-id="198:376">
            <p className="leading-[14px]">{`You're saving $35`}</p>
          </div>
        </div>
        <div className="[word-break:break-word] flex flex-col font-['DIN_Next_LT_Pro:Medium'] justify-end leading-[0] not-italic relative shrink-0 text-[16px] text-black text-right whitespace-nowrap" data-node-id="198:377">
          <p className="leading-[16px]">$200</p>
        </div>
        <div className="[word-break:break-word] flex flex-col font-['DIN_Next_LT_Pro:Regular'] justify-end leading-[0] not-italic relative shrink-0 text-[#929292] text-[16px] text-right whitespace-nowrap" data-node-id="198:420">
          <p className="[text-decoration-skip-ink:none] [text-underline-position:from-font] decoration-from-font decoration-solid leading-[16px] line-through">$230</p>
        </div>
      </div>
    </div>
  );
}
```
