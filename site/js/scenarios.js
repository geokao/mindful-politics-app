// Scripted demo conversations. Every person and every detail here is fictional.
// tests/scenarios.test.mjs runs each turn through the same integrity check the Worker uses.
//
// Each ledger row: [kind, action, raw words, civil words, why]
//   action: "kept" | "restated" | "removed"
// fix: what the author says if they tap "Not quite", and the one change it makes.
(function () {
  "use strict";

  const topics = [
    /* ------------------------------------------------------------------ */
    {
      id: "immigration",
      title: "Immigration and the border",
      tension: "Control who comes in, or fix the way in?",
      people: {
        A: { view: "Ranches near the border. Wants stronger enforcement.", lean: "right" },
        B: { view: "Child of asylum seekers. Wants a fairer way in.", lean: "left" },
      },
      turns: [
        {
          from: "A",
          raw: "You people have never lived anywhere near the border and you have the nerve to lecture me. I find cut fences, strangers cross our land at night, and my wife won't walk to the barn alone anymore. Illegals are pouring in and every one of them broke the law on day one. But sure, call me a racist, that's easier than admitting you just want cheap labor and new voters. If a country can't decide who comes in, it isn't a country.",
          civil: "I'm angry at being lectured by people who have never lived near the border. I find cut fences, strangers cross our land at night, and my wife won't walk to the barn alone anymore. People are pouring in illegally, and every one of them broke the law on day one. I believe your side wants cheap labor and new voters, and finds it easier to call me a racist. If a country can't decide who comes in, it isn't a country.",
          ledger: [
            ["feeling", "restated", "You people have never lived anywhere near the border and you have the nerve to lecture me.", "I'm angry at being lectured by people who have never lived near the border.", "\"You people\" and \"the nerve\" became your anger, in plain words."],
            ["experience", "kept", "I find cut fences, strangers cross our land at night, and my wife won't walk to the barn alone anymore.", "I find cut fences, strangers cross our land at night, and my wife won't walk to the barn alone anymore."],
            ["claim", "restated", "Illegals are pouring in", "People are pouring in illegally", "The noun for the people changed. The claim about the law stayed."],
            ["claim", "kept", "every one of them broke the law on day one", "every one of them broke the law on day one"],
            ["claim", "restated", "But sure, call me a racist, that's easier than admitting you just want cheap labor and new voters.", "I believe your side wants cheap labor and new voters, and finds it easier to call me a racist.", "The sarcasm became your stated belief about the other side's motive, just as strong."],
            ["claim", "kept", "If a country can't decide who comes in, it isn't a country.", "If a country can't decide who comes in, it isn't a country."],
          ],
          rests: { values: ["Law", "Safety at home", "A country's right to decide"], evidence: ["Cut fences and night crossings on the family's land"] },
          underneath: "Is part of this about your wife, and a feeling that nobody would come if you called?",
          you: {
            value: "Order and safety at home. A rule nobody enforces stops being a rule, and the people living closest to the border pay for that first.",
            look: "\"Every one of them broke the law\" is wider than the record. Crossing between official entry points is illegal. Asking for asylum at an official crossing is legal, and some people without status entered on valid visas and stayed too long. Which group are you seeing on your land?",
          },
          them: {
            concern: "Person B hasn't spoken yet. People who disagree here often think first of families who ran from danger and did what they were told to do.",
            strongest: "US law lets people ask for asylum, and a decision can take years. Many who look like rule-breakers are waiting inside a slow legal process.",
          },
          fix: { said: "I don't mean every person who ever came. I mean the ones crossing our land.", from: "every one of them broke the law on day one", to: "the ones crossing our land broke the law on day one" },
        },
        {
          from: "B",
          raw: "Nobody gets to call my parents criminals. They left after a gang threatened to take my brother, they asked for asylum, they showed up to every single hearing, and they've paid taxes here ever since. Your side loves families until the family speaks Spanish. You want a wall because it's easier than admitting you're scared of people who look like me. And spare me the cheap labor line, it's the ranchers and builders on YOUR side doing the hiring.",
          civil: "My parents are not criminals. They left after a gang threatened to take my brother, they asked for asylum, they showed up to every single hearing, and they've paid taxes here ever since. I see your side's love of families stop when the family speaks Spanish. I believe the wall comes from fear of people who look like me, a fear that's hard to admit. And it's the ranchers and builders on your side doing the hiring.",
          ledger: [
            ["claim", "restated", "Nobody gets to call my parents criminals.", "My parents are not criminals.", "The warning became the claim behind it."],
            ["experience", "kept", "They left after a gang threatened to take my brother, they asked for asylum, they showed up to every single hearing, and they've paid taxes here ever since.", "They left after a gang threatened to take my brother, they asked for asylum, they showed up to every single hearing, and they've paid taxes here ever since."],
            ["claim", "restated", "Your side loves families until the family speaks Spanish.", "I see your side's love of families stop when the family speaks Spanish.", "The jab became what you have seen, with the same charge in it."],
            ["claim", "restated", "You want a wall because it's easier than admitting you're scared of people who look like me.", "I believe the wall comes from fear of people who look like me, a fear that's hard to admit.", "A verdict on Person A's motive became your own belief about it."],
            ["jab", "removed", "And spare me the cheap labor line", "", "Mockery. The point beside it stayed."],
            ["claim", "kept", "it's the ranchers and builders on YOUR side doing the hiring", "it's the ranchers and builders on your side doing the hiring"],
          ],
          rests: { values: ["Family", "Fairness to people who follow the process"], evidence: ["One family's asylum case", "Who does the hiring"] },
          underneath: "When you read \"broke the law\", did you hear a judgment on your parents in particular?",
          you: {
            value: "Keeping faith with people who kept their side of the deal. Your family asked, waited, and showed up.",
            look: "Your parents' case is strong, and it doesn't settle every case. Many asylum claims that reach a judge are not granted, and results vary from court to court. What should happen after a claim is heard and denied?",
          },
          them: {
            concern: "Person A described cut fences, strangers at night, and a wife who stopped walking to the barn.",
            strongest: "Immigration courts have long backlogs. A system that takes years to answer is hard on the people waiting and on the people who live where crossings happen.",
          },
          fix: { said: "I can't see inside Person A. I can say what I hear.", from: "I believe the wall comes from fear of people who look like me, a fear that's hard to admit.", to: "When I hear \"wall\", I hear fear of people who look like me." },
        },
        {
          from: "A",
          raw: "Oh, so now I'm scared of brown people. My foreman of twenty years is from Sonora and he's godfather to my son, so save it. Your parents did it the right way and I'd shake their hands. But you keep hiding behind the good ones so nobody has to talk about the cartels making a fortune walking people across my pasture. We found a girl out there last summer, dehydrated, left behind by a smuggler. And your people in the city put up their little yard signs and feel like saints.",
          civil: "I'm not scared of people who look like you. My foreman of twenty years is from Sonora, and he's godfather to my son. Your parents did it the right way, and I'd shake their hands. I think stories like theirs get used so nobody has to talk about the cartels making a fortune walking people across my pasture. We found a girl out there last summer, dehydrated, left behind by a smuggler. I resent people in the city who put up yard signs and feel they've done their part.",
          ledger: [
            ["claim", "restated", "Oh, so now I'm scared of brown people.", "I'm not scared of people who look like you.", "The sarcasm became a direct answer."],
            ["experience", "kept", "My foreman of twenty years is from Sonora and he's godfather to my son", "My foreman of twenty years is from Sonora, and he's godfather to my son."],
            ["jab", "removed", "so save it", "", "A brush-off that carried no claim."],
            ["concession", "kept", "Your parents did it the right way and I'd shake their hands.", "Your parents did it the right way, and I'd shake their hands."],
            ["claim", "restated", "But you keep hiding behind the good ones so nobody has to talk about the cartels making a fortune walking people across my pasture.", "I think stories like theirs get used so nobody has to talk about the cartels making a fortune walking people across my pasture.", "\"Hiding behind\" became your view of how those stories are used."],
            ["experience", "kept", "We found a girl out there last summer, dehydrated, left behind by a smuggler.", "We found a girl out there last summer, dehydrated, left behind by a smuggler."],
            ["feeling", "restated", "And your people in the city put up their little yard signs and feel like saints.", "I resent people in the city who put up yard signs and feel they've done their part.", "The mockery became the resentment under it."],
          ],
          rests: { values: ["Protecting the vulnerable", "Loyalty", "Doing it the right way"], evidence: ["The girl found in the pasture", "Twenty years with a foreman from Sonora"] },
          underneath: "What has stayed with you since the day you found her?",
          you: {
            value: "Protecting people from those who profit from them. The girl in your pasture is the strongest case you have made.",
            look: "Smugglers can earn more when legal routes are narrow, and they can earn more when crossing looks likely to work. Which do you see more of, and what evidence would tell the two apart?",
          },
          them: {
            concern: "Person B hears \"broke the law\" and pictures two people who went to every hearing.",
            strongest: "Work is a large part of the pull, and enforcement often starts with the worker and not with the employer who hired them.",
          },
          fix: { said: "I don't want to be bitter about the signs. I want them to know about her.", from: "I resent people in the city who put up yard signs and feel they've done their part.", to: "I want the people in the city who put up yard signs to know about her." },
        },
        {
          from: "B",
          raw: "Fine, that girl breaks my heart, and no, I didn't know about your foreman. But don't you dare act like a wall would have saved her. People pay smugglers BECAUSE there's no line to stand in, how is that so hard to understand? Your politicians scream about the border every election and then fix nothing, because the screaming works. I'd back going after the cartels tomorrow. I'd even back faster decisions with a real no at the end, if there was a real door at the front.",
          civil: "That girl breaks my heart, and I didn't know about your foreman. I don't believe a wall would have saved her. People pay smugglers because there's no line to stand in. I believe your politicians raise the border every election and then fix nothing, because the anger works for them. I'd back going after the cartels tomorrow. I'd even back faster decisions with a real no at the end, if there was a real door at the front.",
          ledger: [
            ["feeling", "kept", "that girl breaks my heart", "That girl breaks my heart"],
            ["concession", "kept", "I didn't know about your foreman", "I didn't know about your foreman"],
            ["claim", "restated", "But don't you dare act like a wall would have saved her.", "I don't believe a wall would have saved her.", "The warning became your claim about the wall."],
            ["claim", "kept", "People pay smugglers BECAUSE there's no line to stand in", "People pay smugglers because there's no line to stand in."],
            ["jab", "removed", "how is that so hard to understand?", "", "It called the reader slow. The claim beside it stayed."],
            ["claim", "restated", "Your politicians scream about the border every election and then fix nothing, because the screaming works.", "I believe your politicians raise the border every election and then fix nothing, because the anger works for them.", "\"Scream\" became \"raise\". The charge about motive stayed, as your belief."],
            ["claim", "kept", "I'd back going after the cartels tomorrow.", "I'd back going after the cartels tomorrow."],
            ["concession", "kept", "I'd even back faster decisions with a real no at the end, if there was a real door at the front.", "I'd even back faster decisions with a real no at the end, if there was a real door at the front."],
          ],
          rests: { values: ["Mercy", "A process that gives an answer"], evidence: ["Smugglers profit when legal routes are few", "Repeated elections with no fix"] },
          underneath: "You offered \"a real no at the end\". What would you need in order to trust the person who says no?",
          you: {
            value: "Fairness in both directions: a way in, and an answer that counts. You offered a trade.",
            look: "\"No line to stand in\" is true for many people and false for some. Legal routes exist, and they are narrow, slow, and tied to country and family. Which missing route would have helped that girl?",
          },
          them: {
            concern: "Person A wants crossings controlled and smugglers stopped, and says your parents did it right.",
            strongest: "People who want enforcement first argue that a new door, without control beside it, brings more people to the smugglers before it helps anyone. What happened after past policy changes is a fair question to look up together.",
          },
          fix: { said: "Both parties do this. I shouldn't only say yours.", from: "I believe your politicians raise the border", to: "I believe politicians in both parties raise the border" },
        },
      ],
      end: {
        A: { self: "What I want most is control over who crosses, and the smugglers out of business.", other: "Person B would accept a firm no after a fair hearing." },
        B: { self: "I care about a process that gives an answer, even when the answer is no.", other: "Person A's worry is the land at night and the people running the crossings." },
        open: "Whether to control the border first or open a legal route first.",
      },
    },

    /* ------------------------------------------------------------------ */
    {
      id: "housing",
      title: "Housing, the economy, and government",
      tension: "Limit rents, or get out of the way of building?",
      people: {
        A: { view: "Rents, works two jobs, has a daughter. Wants rent limits and public building.", lean: "left" },
        B: { view: "Electrician who owns one duplex. Wants fewer rules and more building.", lean: "right" },
      },
      turns: [
        {
          from: "A",
          raw: "My rent went up again and I already work two jobs, so please, tell me more about the magic of the free market. My daughter sleeps in the living room. Landlords are parasites, they don't build anything, they just sit there collecting half my paycheck. Every vacant luxury tower in this city proves it was never about supply, it's greed. The government should cap rents and build housing, period, because the market has had its chance and it failed us.",
          civil: "My rent went up again and I already work two jobs. My daughter sleeps in the living room. Hearing praise for the free market is hard from here. I believe landlords take without building anything, and half my paycheck goes to one. Every vacant luxury tower in this city proves it was never about supply, it's greed. The government should cap rents and build housing, because the market has had its chance and it failed us.",
          ledger: [
            ["experience", "kept", "My rent went up again and I already work two jobs", "My rent went up again and I already work two jobs."],
            ["feeling", "restated", "so please, tell me more about the magic of the free market", "Hearing praise for the free market is hard from here.", "The sarcasm became how it feels to hear that praise."],
            ["experience", "kept", "My daughter sleeps in the living room.", "My daughter sleeps in the living room."],
            ["claim", "restated", "Landlords are parasites, they don't build anything, they just sit there collecting half my paycheck.", "I believe landlords take without building anything, and half my paycheck goes to one.", "\"Parasites\" became the claim inside it: taking without building."],
            ["claim", "kept", "Every vacant luxury tower in this city proves it was never about supply, it's greed.", "Every vacant luxury tower in this city proves it was never about supply, it's greed."],
            ["claim", "kept", "The government should cap rents and build housing", "The government should cap rents and build housing"],
            ["claim", "kept", "because the market has had its chance and it failed us", "because the market has had its chance and it failed us"],
          ],
          rests: { values: ["Fairness for working people", "A stable home for a child"], evidence: ["Rent set against two paychecks", "Empty luxury units in the city"] },
          underneath: "Is the hardest part the money, or your daughter not having a door to close?",
          you: {
            value: "Two jobs should be enough to house a child. Start there and a landlord can agree with you.",
            look: "Rent limits help people stay in the homes they have. Many economists also expect them to shrink or wear down the supply over time. Who would a cap in your city leave out?",
          },
          them: {
            concern: "Person B hasn't spoken yet. People who disagree here often worry that rules meant to protect tenants stop new homes from being built.",
            strongest: "Economists with very different politics largely agree that where building is slow or restricted, housing costs climb.",
          },
          fix: { said: "I'm not angry at every landlord. I mean mine, and the big companies.", from: "I believe landlords take without building anything, and half my paycheck goes to one.", to: "I believe my landlord and the big companies take without building anything, and half my paycheck goes there." },
        },
        {
          from: "B",
          raw: "Take without building? I'm an electrician, I own one duplex, and I rewired it with my own two hands after the last tenants trashed it. You have no clue what taxes, insurance and a new roof cost, and people like you never want to hear it. You want free stuff and you want me to pay for it. I've been waiting on a permit for two units in my own backyard for over a year because your precious city government can't read a drawing. And you want to hand those clowns the whole housing market? Good luck.",
          civil: "Taking without building isn't true of me. I'm an electrician, I own one duplex, and I rewired it with my own two hands after the last tenants trashed it. You don't know what taxes, insurance and a new roof cost, and I find renters never want to hear it. You're asking for something free, and I'd be the one paying. I've been waiting on a permit for two units in my own backyard for over a year because the city can't read a drawing. I don't trust that same city with the whole housing market.",
          ledger: [
            ["claim", "restated", "Take without building?", "Taking without building isn't true of me.", "The retort became a direct answer."],
            ["experience", "kept", "I'm an electrician, I own one duplex, and I rewired it with my own two hands after the last tenants trashed it.", "I'm an electrician, I own one duplex, and I rewired it with my own two hands after the last tenants trashed it."],
            ["claim", "restated", "You have no clue what taxes, insurance and a new roof cost, and people like you never want to hear it.", "You don't know what taxes, insurance and a new roof cost, and I find renters never want to hear it.", "\"No clue\" and \"people like you\" went. Both claims stayed."],
            ["claim", "restated", "You want free stuff and you want me to pay for it.", "You're asking for something free, and I'd be the one paying.", "A guess about what Person A wants became your claim about who pays."],
            ["experience", "kept", "I've been waiting on a permit for two units in my own backyard for over a year", "I've been waiting on a permit for two units in my own backyard for over a year"],
            ["claim", "restated", "because your precious city government can't read a drawing", "because the city can't read a drawing", "The sneer went. The complaint about the city stayed."],
            ["claim", "restated", "And you want to hand those clowns the whole housing market? Good luck.", "I don't trust that same city with the whole housing market.", "\"Clowns\" and \"good luck\" became your distrust."],
          ],
          rests: { values: ["Self-reliance", "Ownership earned by work", "Limited government"], evidence: ["One duplex and what it costs to run", "A permit stuck for over a year"] },
          underneath: "Did \"take without building\" sound like your own work didn't count?",
          you: {
            value: "Ownership earned by work. You repaired what you own, and you want that counted.",
            look: "Your costs are real, and the next increase still arrives on someone with two jobs. What would you say to a tenant who has never been late and can't absorb one more?",
          },
          them: {
            concern: "Person A works two jobs and has a child sleeping in the living room. The request is for a home that stays put.",
            strongest: "New housing takes years to build, and rent is due every month. More supply later doesn't help with this lease.",
          },
          fix: { said: "I don't think they want a handout. I think they haven't said who pays.", from: "You're asking for something free, and I'd be the one paying.", to: "I'd like to hear who pays for a rent cap, because I think it's me." },
        },
        {
          from: "A",
          raw: "Okay, one duplex. Congratulations, you're the exception that every billionaire landlord hides behind. My building got bought by some investment company and now I pay a robot and nobody fixes the heat. You want to cut red tape? Great, so they can throw up more glass boxes I'll never live in. People like you always say \"just build\" and never say for WHO. I don't want free stuff, I want to stop moving my kid every single year. And a year for two units is insane, I'll give you that.",
          civil: "You own one duplex, and I think every billionaire landlord hides behind owners like you. My building got bought by some investment company, and now I pay a robot and nobody fixes the heat. If you cut red tape, I expect more glass boxes I'll never live in. I hear \"just build\" all the time and never hear for whom. I don't want free stuff, I want to stop moving my kid every single year. And a year for two units is insane, I'll give you that.",
          ledger: [
            ["jab", "removed", "Congratulations", "", "Sarcasm. The claim after it stayed."],
            ["claim", "restated", "you're the exception that every billionaire landlord hides behind", "I think every billionaire landlord hides behind owners like you", "Turned from a dig at Person B into your view of large owners."],
            ["concession", "restated", "Okay, one duplex.", "You own one duplex", "The same point as a full sentence."],
            ["experience", "kept", "My building got bought by some investment company and now I pay a robot and nobody fixes the heat.", "My building got bought by some investment company, and now I pay a robot and nobody fixes the heat."],
            ["claim", "restated", "You want to cut red tape? Great, so they can throw up more glass boxes I'll never live in.", "If you cut red tape, I expect more glass boxes I'll never live in.", "The sarcasm became your prediction."],
            ["claim", "restated", "People like you always say \"just build\" and never say for WHO.", "I hear \"just build\" all the time and never hear for whom.", "\"People like you\" went. The complaint stayed."],
            ["claim", "kept", "I don't want free stuff, I want to stop moving my kid every single year.", "I don't want free stuff, I want to stop moving my kid every single year."],
            ["concession", "kept", "And a year for two units is insane, I'll give you that.", "And a year for two units is insane, I'll give you that."],
          ],
          rests: { values: ["Stability for a child", "Owners who answer for their buildings"], evidence: ["One building after it was sold", "Moving every year"] },
          underneath: "What did the last move cost your daughter?",
          you: {
            value: "Stability. Your clearest line is that you want to stop moving your kid every year.",
            look: "Expensive new buildings and your rent can be connected. New construction can ease rents nearby over time, though it rarely reaches the lowest incomes on its own. What would have to be built for a family like yours?",
          },
          them: {
            concern: "Person B wants to add two homes and can't get an answer from the city.",
            strongest: "The permit delay hurts renters too. Two backyard units are two homes that a family could be living in now.",
          },
          fix: { said: "I'm for building. I want a share of what gets built.", from: "If you cut red tape, I expect more glass boxes I'll never live in.", to: "If you cut red tape, I want some of what gets built to be for people like me." },
        },
        {
          from: "B",
          raw: "See, this is what kills me. You and I are both getting squeezed, and you keep voting for the same geniuses who squeeze us. No heat is disgusting, I'd have that fixed the same day, and any owner who won't should be fined till it hurts. But slap a cap on my duplex and I'm done, I'll sell, and guess who buys it? Your investment company. You never think past step one. Let me build my two units and I'll rent one to a family with kids, and put that in writing.",
          civil: "You and I are both getting squeezed, and it frustrates me that you keep voting for the people who squeeze us. No heat is disgusting. I'd have that fixed the same day, and any owner who won't should be fined till it hurts. But slap a cap on my duplex and I'm done. I'll sell, and your investment company will buy. I don't think you've followed the cap past step one. Let me build my two units and I'll rent one to a family with kids, and put that in writing.",
          ledger: [
            ["feeling", "restated", "See, this is what kills me.", "it frustrates me", "Your frustration, in plain words."],
            ["claim", "restated", "You and I are both getting squeezed, and you keep voting for the same geniuses who squeeze us.", "You and I are both getting squeezed, and it frustrates me that you keep voting for the people who squeeze us.", "\"Geniuses\" was a sneer. The complaint about the vote stayed."],
            ["claim", "kept", "I'd have that fixed the same day, and any owner who won't should be fined till it hurts.", "I'd have that fixed the same day, and any owner who won't should be fined till it hurts."],
            ["feeling", "kept", "No heat is disgusting", "No heat is disgusting."],
            ["claim", "kept", "But slap a cap on my duplex and I'm done, I'll sell", "But slap a cap on my duplex and I'm done. I'll sell"],
            ["claim", "restated", "guess who buys it? Your investment company.", "your investment company will buy", "The taunt became a prediction."],
            ["claim", "restated", "You never think past step one.", "I don't think you've followed the cap past step one.", "A verdict on Person A became a point about the policy."],
            ["claim", "kept", "Let me build my two units and I'll rent one to a family with kids, and put that in writing.", "Let me build my two units and I'll rent one to a family with kids, and put that in writing."],
          ],
          rests: { values: ["Responsibility", "Keeping what you build", "Practical fixes"], evidence: ["What one small owner would do under a cap", "Who would buy the duplex"] },
          underneath: "Are you worried that one more rule would take away the place you rebuilt?",
          you: {
            value: "Responsibility. An owner who won't fix the heat should answer for it, and you said so.",
            look: "\"I'll sell\" tells Person A what you would do. What did other small owners do where a cap was tried? City records would show who sold, who converted, and who stayed.",
          },
          them: {
            concern: "Person A wants one lease that lasts. A cap is one way to get there, and Person A may accept another.",
            strongest: "Without some limit, a good tenant can do everything right and still have to move. Your offer helps one family, and Person A is asking about the rest.",
          },
          fix: { said: "I don't know how Person A votes. That was a guess.", from: "it frustrates me that you keep voting for the people who squeeze us", to: "it frustrates me that the city keeps squeezing us both" },
        },
      ],
      end: {
        A: { self: "Staying put with my daughter comes first. A cap is one tool, and I'd look at others.", other: "Person B would back heavy fines for owners who let buildings fail." },
        B: { self: "I'm defending the work I put into one building.", other: "Person A wants to pay rent and stay." },
        open: "Whether a limit on rent increases helps more families than it costs.",
      },
    },

    /* ------------------------------------------------------------------ */
    {
      id: "speech",
      title: "Free speech and online harm",
      tension: "Who decides what comes down?",
      people: {
        A: { view: "Parent, locked out of a social account. Puts open speech first.", lean: "right" },
        B: { view: "Teacher of a student who was harassed. Puts protection first.", lean: "left" },
      },
      turns: [
        {
          from: "A",
          raw: "I got locked out of my account for posting a question about my kid's school policy. A QUESTION. You censorship people are cowards who can't win an argument, so you get some kid moderator to delete it. \"Misinformation\" just means whatever the left doesn't want said this week. Half of what got people banned a few years ago turned out to be right. You'd have burned books and called it safety.",
          civil: "I got locked out of my account for posting a question about my kid's school policy. A question. I think your side fears it can't win the argument, so a young moderator deletes the question. \"Misinformation\" just means whatever the left doesn't want said this week. Half of what got people banned a few years ago turned out to be right. To me this is book burning, renamed safety.",
          ledger: [
            ["experience", "kept", "I got locked out of my account for posting a question about my kid's school policy.", "I got locked out of my account for posting a question about my kid's school policy."],
            ["claim", "kept", "A QUESTION.", "A question."],
            ["claim", "restated", "You censorship people are cowards who can't win an argument, so you get some kid moderator to delete it.", "I think your side fears it can't win the argument, so a young moderator deletes the question.", "\"Cowards\" became the fear you believe is behind the deleting."],
            ["claim", "kept", "\"Misinformation\" just means whatever the left doesn't want said this week.", "\"Misinformation\" just means whatever the left doesn't want said this week."],
            ["claim", "kept", "Half of what got people banned a few years ago turned out to be right.", "Half of what got people banned a few years ago turned out to be right."],
            ["claim", "restated", "You'd have burned books and called it safety.", "To me this is book burning, renamed safety.", "An accusation about Person B became your comparison."],
          ],
          rests: { values: ["Freedom to ask", "A parent's say", "Fair argument"], evidence: ["A locked account", "Past bans that later looked wrong"] },
          underneath: "Was the worst of it losing the account, or that nobody would tell you why?",
          you: {
            value: "The right to ask out loud. A question about your own child's school sits close to the center of what free speech protects.",
            look: "In the US, the First Amendment limits the government, and a private platform can set its own rules. Is your complaint about the law, or about how much power a few companies hold? And for \"half turned out to be right\": which posts, and who counted?",
          },
          them: {
            concern: "Person B hasn't spoken yet. People who disagree here often picture one person who was targeted and then went silent.",
            strongest: "Harassment removes speech too. When threats drive someone offline, a voice is gone and no rule was ever applied.",
          },
          fix: { said: "Say \"some\". I can't back up \"half\".", from: "Half of what got people banned a few years ago turned out to be right.", to: "Some of what got people banned a few years ago turned out to be right." },
        },
        {
          from: "B",
          raw: "Must be nice to worry about a locked account. One of my students had her photos passed around while hundreds of strangers told her to disappear, and your \"free speech\" heroes laughed at her. She stopped coming to school. You don't care about speech, you care about being allowed to be cruel with no consequences. Everyone knows these companies could stop it tomorrow and won't, because outrage pays. So no, I'm not crying about your question.",
          civil: "A locked account sounds small to me. One of my students had her photos passed around while hundreds of strangers told her to disappear, and people who call themselves free speech defenders laughed at her. She stopped coming to school. I believe what your side is defending is cruelty with no consequences. These companies could stop it tomorrow and won't, because outrage pays. So your question doesn't get my sympathy.",
          ledger: [
            ["claim", "restated", "Must be nice to worry about a locked account.", "A locked account sounds small to me.", "The sarcasm became the comparison behind it."],
            ["experience", "kept", "One of my students had her photos passed around while hundreds of strangers told her to disappear", "One of my students had her photos passed around while hundreds of strangers told her to disappear"],
            ["claim", "restated", "your \"free speech\" heroes laughed at her", "people who call themselves free speech defenders laughed at her", "\"Heroes\" was a sneer, and \"your\" pinned it on Person A."],
            ["experience", "kept", "She stopped coming to school.", "She stopped coming to school."],
            ["claim", "restated", "You don't care about speech, you care about being allowed to be cruel with no consequences.", "I believe what your side is defending is cruelty with no consequences.", "A verdict on Person A's heart became your belief about the position."],
            ["claim", "restated", "Everyone knows these companies could stop it tomorrow and won't, because outrage pays.", "These companies could stop it tomorrow and won't, because outrage pays.", "\"Everyone knows\" went. The claim is as strong without it."],
            ["feeling", "restated", "So no, I'm not crying about your question.", "So your question doesn't get my sympathy.", "The same feeling, without the mockery."],
          ],
          rests: { values: ["Care for the vulnerable", "Accountability"], evidence: ["What happened to one student", "Companies earn from attention"] },
          underneath: "Do you wish you had been able to do more for her?",
          you: {
            value: "Protecting someone who can't protect herself. You watched a student lose school over this.",
            look: "Threats and stalking are already crimes in most places. Would a new rule have helped her, or someone enforcing the old one? And for \"could stop it tomorrow\": what do the companies' own reports show about wrongful removals and missed threats?",
          },
          them: {
            concern: "Person A asked a question about a child's school and was shut out with no explanation.",
            strongest: "Rules written to stop cruelty are applied by people and software that make mistakes, and the person on the wrong end often has no real appeal.",
          },
          fix: { said: "That's about the people who did this to her. It isn't about Person A.", from: "I believe what your side is defending is cruelty with no consequences.", to: "I believe some people use free speech as cover for cruelty with no consequences." },
        },
        {
          from: "A",
          raw: "That's disgusting, and whoever did that to her belongs in court, not on some moderator's to-do list. But quit lumping me in with them. You people take one horrible story and use it to shut up everyone who votes wrong. Threats are already illegal. So arrest them! Instead you want a giant machine deciding what's \"harmful,\" and you never once imagine it in the hands of someone you hate. That's either naive or dishonest.",
          civil: "That's disgusting, and whoever did that to her belongs in court, not on some moderator's to-do list. I'm not one of them. I believe horrible stories like hers get used to silence everyone who votes differently. Threats are already illegal. So arrest them. Instead you want a giant machine deciding what's \"harmful.\" I never hear you picture it run by someone you hate. I think your side misses that risk or isn't saying so.",
          ledger: [
            ["feeling", "kept", "That's disgusting, and whoever did that to her belongs in court, not on some moderator's to-do list.", "That's disgusting, and whoever did that to her belongs in court, not on some moderator's to-do list."],
            ["claim", "restated", "But quit lumping me in with them.", "I'm not one of them.", "The order became the claim behind it."],
            ["claim", "restated", "You people take one horrible story and use it to shut up everyone who votes wrong.", "I believe horrible stories like hers get used to silence everyone who votes differently.", "\"You people\" went. The charge stayed, as your belief."],
            ["claim", "kept", "Threats are already illegal.", "Threats are already illegal."],
            ["claim", "kept", "So arrest them!", "So arrest them."],
            ["claim", "kept", "Instead you want a giant machine deciding what's \"harmful,\"", "Instead you want a giant machine deciding what's \"harmful.\""],
            ["claim", "restated", "you never once imagine it in the hands of someone you hate", "I never hear you picture it run by someone you hate.", "A claim about Person B's mind became what you have heard."],
            ["claim", "restated", "That's either naive or dishonest.", "I think your side misses that risk or isn't saying so.", "Two labels became the two claims inside them."],
          ],
          rests: { values: ["Equal rules", "Limits on power", "Due process"], evidence: ["Threats are already crimes", "Power changes hands"] },
          underneath: "Do you expect the next rule to be used on you?",
          you: {
            value: "Equal rules. You're asking for a standard that still works when the other side holds the power.",
            look: "\"Arrest them\" needs someone who will take the case. Online threats can be hard to trace and slow to investigate. What should happen when nobody picks it up?",
          },
          them: {
            concern: "Person B is thinking of one girl who stopped coming to school, and of who was going to act that week.",
            strongest: "Courts are slow, and a pile-on can take hours. By the time a case is heard, the damage is done.",
          },
          fix: { said: "I don't want to sound as if I doubt her.", from: "I believe horrible stories like hers get used to silence everyone who votes differently.", to: "I believe her, and I've watched stories like hers get used to silence people who had no part in them." },
        },
        {
          from: "B",
          raw: "Arrest them, sure. I called. You know what the officer told me? Get her off the internet. So forgive me if I laugh at \"already illegal.\" You're so busy guarding against some imaginary tyrant that you walk right past the actual kid. But fine. I would not want that machine run by people I can't stand, I hadn't thought about it like that and I hate that you're right. So what do you want? Because \"nothing\" is not an answer I can take back to her mother.",
          civil: "I did call. The officer told me to get her off the internet, so \"already illegal\" sounds empty to me. I think guarding against a future tyrant is making you walk right past the actual kid. Fine, I would not want that machine run by people I can't stand. I hadn't thought about it like that, and I hate that you're right. So what do you want? Because \"nothing\" is not an answer I can take back to her mother.",
          ledger: [
            ["experience", "restated", "Arrest them, sure. I called.", "I did call.", "The \"sure\" was sarcasm. The fact stayed."],
            ["experience", "restated", "You know what the officer told me? Get her off the internet.", "The officer told me to get her off the internet", "The question was for effect. The officer's words stayed."],
            ["claim", "restated", "So forgive me if I laugh at \"already illegal.\"", "so \"already illegal\" sounds empty to me", "The mockery became your point: the law was there and did nothing."],
            ["claim", "restated", "You're so busy guarding against some imaginary tyrant that you walk right past the actual kid.", "I think guarding against a future tyrant is making you walk right past the actual kid.", "\"Imaginary\" became \"future\", and the verdict became your view. Tell us if you want \"imaginary\" back."],
            ["concession", "kept", "But fine. I would not want that machine run by people I can't stand", "Fine, I would not want that machine run by people I can't stand."],
            ["concession", "kept", "I hadn't thought about it like that and I hate that you're right", "I hadn't thought about it like that, and I hate that you're right."],
            ["question", "kept", "So what do you want?", "So what do you want?"],
            ["claim", "kept", "Because \"nothing\" is not an answer I can take back to her mother.", "Because \"nothing\" is not an answer I can take back to her mother."],
          ],
          rests: { values: ["Care", "Someone being answerable"], evidence: ["A call to the police and the officer's answer"] },
          underneath: "Are you still carrying that phone call?",
          you: {
            value: "Somebody has to act in time. You're asking who, and how soon.",
            look: "You now share Person A's worry about who runs the machine. What limit would you put on it: a stated reason, an appeal, a deadline?",
          },
          them: {
            concern: "Person A wants crimes treated as crimes, and ordinary questions left alone.",
            strongest: "Power to remove speech outlasts the people who asked for it. The next people to hold that power may not share your judgment.",
          },
          fix: { said: "Make it a request. I'm asking now.", from: "I think guarding against a future tyrant is making you walk right past the actual kid.", to: "Please look at the actual kid as hard as you look at a future tyrant." },
        },
      ],
      end: {
        A: { self: "I want rules that come with a reason and an appeal, whoever is in charge.", other: "Person B called for help, and nobody came." },
        B: { self: "What I care about most is someone acting in time.", other: "Person A wants the people who did this in court." },
        open: "How fast a post should come down before anyone has judged it.",
      },
    },

    /* ------------------------------------------------------------------ */
    {
      id: "healthcare",
      title: "Healthcare",
      tension: "One public plan, or more choice?",
      people: {
        A: { view: "Has a sister with diabetes. Wants public coverage for everyone.", lean: "left" },
        B: { view: "Self-employed, lost a father. Wants choice and clear prices.", lean: "right" },
      },
      turns: [
        {
          from: "A",
          raw: "My sister rationed her insulin because she was between jobs. Between jobs! In the richest country on earth. And you lot would rather watch people die than pay one extra dollar in taxes. Every other civilized country figured this out decades ago, but Americans are too selfish and too brainwashed to do it. Healthcare is a human right, and anyone who says otherwise has never held a relative's hand in an emergency room.",
          civil: "My sister rationed her insulin because she was between jobs, in the richest country on earth. I believe your side would let people die before paying one extra dollar in taxes. Every other wealthy country figured this out decades ago. I think selfishness and false information are what stop us. Healthcare is a human right, and I don't think anyone who has held a relative's hand in an emergency room would say otherwise.",
          ledger: [
            ["experience", "kept", "My sister rationed her insulin because she was between jobs. Between jobs! In the richest country on earth.", "My sister rationed her insulin because she was between jobs, in the richest country on earth."],
            ["claim", "restated", "And you lot would rather watch people die than pay one extra dollar in taxes.", "I believe your side would let people die before paying one extra dollar in taxes.", "\"You lot\" went. The charge stayed at full strength, as your belief."],
            ["claim", "restated", "Every other civilized country figured this out decades ago", "Every other wealthy country figured this out decades ago", "\"Civilized\" was a dig. \"Wealthy\" makes the same comparison."],
            ["claim", "restated", "but Americans are too selfish and too brainwashed to do it", "I think selfishness and false information are what stop us", "Labels for people became causes you can argue about."],
            ["claim", "kept", "Healthcare is a human right", "Healthcare is a human right"],
            ["claim", "restated", "anyone who says otherwise has never held a relative's hand in an emergency room", "I don't think anyone who has held a relative's hand in an emergency room would say otherwise", "A guess about Person B's life became your belief about what that night teaches."],
          ],
          rests: { values: ["Care for the sick", "Human dignity"], evidence: ["A sister rationing insulin", "Other wealthy countries cover nearly everyone"] },
          underneath: "Are you afraid it will happen to her again?",
          you: {
            value: "Nobody should lose their medicine because they lost a job.",
            look: "Other wealthy countries do cover nearly everyone, and they do it in different ways. Some run one public plan. Some require private insurance and regulate it closely. Which of those are you asking for?",
          },
          them: {
            concern: "Person B hasn't spoken yet. People who disagree here often fear paying more for care they can't choose and can't get in time.",
            strongest: "Some countries with public coverage have long waits for planned surgery, and every system still has to decide what it won't pay for.",
          },
          fix: { said: "I want to ask. I don't want to accuse.", from: "I believe your side would let people die before paying one extra dollar in taxes.", to: "Help me understand how lower taxes can come before her life." },
        },
        {
          from: "B",
          raw: "Don't you dare put your sister on my conscience. I'm self-employed, I pay more for insurance than for my house, and it covers nothing until I'm half dead. That's YOUR side's law, by the way, the one that was going to save us all. My dad waited months at the kind of government hospital you people dream about, and by then it had spread. And your answer is more of that? You socialists fall in love with the word \"right\" and never ask who pays the bill or who does the work.",
          civil: "I won't carry the blame for your sister. I'm self-employed, I pay more for insurance than for my house, and it covers nothing until I'm half dead. That came from your side's law, the one that promised to fix this. My dad waited months at the kind of government hospital your side wants more of, and by then it had spread. I can't accept more of that as the answer. I hear people on your side call care a \"right\" and never ask who pays the bill or who does the work.",
          ledger: [
            ["claim", "restated", "Don't you dare put your sister on my conscience.", "I won't carry the blame for your sister.", "The warning became where you stand."],
            ["experience", "kept", "I'm self-employed, I pay more for insurance than for my house, and it covers nothing until I'm half dead.", "I'm self-employed, I pay more for insurance than for my house, and it covers nothing until I'm half dead."],
            ["claim", "restated", "That's YOUR side's law, by the way, the one that was going to save us all.", "That came from your side's law, the one that promised to fix this.", "\"Save us all\" was mockery. The broken promise is the claim."],
            ["experience", "restated", "My dad waited months at the kind of government hospital you people dream about, and by then it had spread.", "My dad waited months at the kind of government hospital your side wants more of, and by then it had spread.", "\"You people dream about\" became \"your side wants more of\"."],
            ["claim", "restated", "And your answer is more of that?", "I can't accept more of that as the answer.", "The retort became your position."],
            ["claim", "restated", "You socialists fall in love with the word \"right\" and never ask who pays the bill or who does the work.", "I hear people on your side call care a \"right\" and never ask who pays the bill or who does the work.", "\"You socialists\" was a label. The question about who pays stayed."],
          ],
          rests: { values: ["Personal responsibility", "Value for money"], evidence: ["Premiums higher than a mortgage", "A father's wait"] },
          underneath: "How much of this is about your dad?",
          you: {
            value: "Getting what you pay for. You did your share and got very little back.",
            look: "Your dad's wait is a serious charge against that hospital. Private insurance also delays and denies care. What would a fair comparison show for an illness like his? And how much of your premium comes from the law, and how much from rising prices?",
          },
          them: {
            concern: "Person A watched a sister ration medicine after losing a job, because here coverage is so often tied to work.",
            strongest: "The US spends more per person on health care than other wealthy countries, and people here don't live longer for it.",
          },
          fix: { said: "Start with her. I skipped right past her.", from: "I won't carry the blame for your sister.", to: "I'm sorry about your sister, and I won't carry the blame for what happened to her." },
        },
        {
          from: "A",
          raw: "I'm sorry about your dad. I mean it. But come on, you're furious at a hospital that was starved of money by the very politicians you vote for, and then you point at it and say see, government doesn't work. That's the oldest con in the book and you fell for it. You pay more than your mortgage and it covers nothing, and you're DEFENDING this? Who do you think is getting rich off you? It isn't my sister.",
          civil: "I'm sorry about your dad. I mean it. I believe that hospital was starved of money by the very politicians you vote for, and then held up as proof that government doesn't work. I think that's an old con, and that it worked on you. You pay more than your mortgage and it covers nothing, and I can't understand defending this. Somebody is getting rich off you. It isn't my sister.",
          ledger: [
            ["feeling", "kept", "I'm sorry about your dad. I mean it.", "I'm sorry about your dad. I mean it."],
            ["claim", "restated", "But come on, you're furious at a hospital that was starved of money by the very politicians you vote for, and then you point at it and say see, government doesn't work.", "I believe that hospital was starved of money by the very politicians you vote for, and then held up as proof that government doesn't work.", "\"Come on, you're furious\" went. The charge about the funding stayed."],
            ["claim", "restated", "That's the oldest con in the book and you fell for it.", "I think that's an old con, and that it worked on you.", "The taunt became your belief. This one is still sharp, so check that you want it."],
            ["claim", "restated", "You pay more than your mortgage and it covers nothing, and you're DEFENDING this?", "You pay more than your mortgage and it covers nothing, and I can't understand defending this.", "The shout became your confusion."],
            ["claim", "restated", "Who do you think is getting rich off you?", "Somebody is getting rich off you.", "The question already had its answer inside, so it became the claim."],
            ["claim", "kept", "It isn't my sister.", "It isn't my sister."],
          ],
          rests: { values: ["Solidarity", "Accountability for profit"], evidence: ["What Person B pays for coverage", "How that hospital was funded"] },
          underneath: "When you read \"it covers nothing\", did it sound like your sister's story in another house?",
          you: {
            value: "Solidarity. You see one system hurting two families.",
            look: "\"Starved of money\" can be checked, because public hospital budgets are published. Did funding fall behind the number of patients, or was the money there and the hospital still failed?",
          },
          them: {
            concern: "Person B is angry at the insurance too, and says the last promised fix cost more and delivered less.",
            strongest: "When one provider runs everything and it fails you, there is nowhere else to go. Person B's father is the example.",
          },
          fix: { said: "Telling them they were fooled won't help. Take it out.", from: "I think that's an old con, and that it worked on you. ", to: "" },
        },
        {
          from: "B",
          raw: "I'm not defending it, genius, I said it's garbage. I defend being able to walk away. When that hospital failed my dad there was no second door, and you want one door for the entire country. Insurance companies can rot for all I care. You want something that would've helped your sister? Let people buy insulin without begging some corporation, let me see the price BEFORE I'm on the table, and stop chaining insurance to a job. Nobody in your party wants to hear that because there's no new agency in it.",
          civil: "I'm not defending it, I said it's garbage. I defend being able to walk away. When that hospital failed my dad there was no second door, and you want one door for the entire country. I have no loyalty to insurance companies. For your sister: let people buy insulin without begging some corporation, let me see the price before I'm on the table, and stop chaining insurance to a job. I believe nobody in your party wants to hear that because there's no new agency in it.",
          ledger: [
            ["claim", "kept", "I'm not defending it", "I'm not defending it"],
            ["jab", "removed", "genius", "", "Name-calling."],
            ["claim", "kept", "I said it's garbage", "I said it's garbage"],
            ["claim", "kept", "I defend being able to walk away.", "I defend being able to walk away."],
            ["experience", "kept", "When that hospital failed my dad there was no second door", "When that hospital failed my dad there was no second door"],
            ["claim", "kept", "you want one door for the entire country", "you want one door for the entire country"],
            ["feeling", "restated", "Insurance companies can rot for all I care.", "I have no loyalty to insurance companies.", "The curse became the point: you are not on their side."],
            ["claim", "restated", "You want something that would've helped your sister?", "For your sister:", "The challenge became the offer inside it."],
            ["claim", "kept", "Let people buy insulin without begging some corporation, let me see the price BEFORE I'm on the table, and stop chaining insurance to a job.", "let people buy insulin without begging some corporation, let me see the price before I'm on the table, and stop chaining insurance to a job."],
            ["claim", "restated", "Nobody in your party wants to hear that because there's no new agency in it.", "I believe nobody in your party wants to hear that because there's no new agency in it.", "A motive stated as fact became your belief."],
          ],
          rests: { values: ["The power to leave", "Clear prices"], evidence: ["No alternative when one hospital failed", "Prices hidden until after treatment"] },
          underneath: "If there had been a second door for your dad, what would it have been?",
          you: {
            value: "The power to leave. A second door is what you wanted for your father.",
            look: "Choice works when a person can compare and wait. In an emergency neither is possible. Where would you want a guarantee, and where a market?",
          },
          them: {
            concern: "Person A wants to know that a lost job won't cost someone their medicine. You just offered one way: separate insurance from work.",
            strongest: "Separating insurance from jobs leaves a hard question open. Who covers people whose illness costs far more than they can pay? That is the best case for public coverage.",
          },
          fix: { said: "End with a question I'd like answered.", from: "I believe nobody in your party wants to hear that because there's no new agency in it.", to: "Would your party back that, even with no new agency in it?" },
        },
      ],
      end: {
        A: { self: "I can't accept medicine depending on a job. I'm less sure there is only one way to fix that.", other: "Person B wants a second door because of a father's wait." },
        B: { self: "I'm for choice, and I have no love for this system.", other: "Person A wants coverage that survives a lost job." },
        open: "Whether one public plan or several competing ones would have protected both the sister and the father.",
      },
    },

    /* ------------------------------------------------------------------ */
    {
      id: "ai-jobs",
      title: "AI and jobs",
      tension: "Whose work pays for the progress?",
      people: {
        A: { view: "Illustrator of children's books. Wants consent and pay for artists.", lean: "worried" },
        B: { view: "Bakery owner with three employees. Relies on AI to keep up.", lean: "hopeful" },
      },
      turns: [
        {
          from: "A",
          raw: "Congratulations on your little robot helper. I drew children's books for fifteen years, and last month a client told me they'd \"go another direction,\" which means a machine trained on work like mine, without asking and without paying. You tech people steal everyone's work and call it progress. You'd sell your own grandmother for a faster spreadsheet. This stuff is going to wipe out every creative job there is, and you'll be cheering.",
          civil: "I drew children's books for fifteen years, and last month a client told me they'd \"go another direction,\" which means a machine trained on work like mine, without asking and without paying. I call that stealing, and I hear your side call it progress. I think tech people will trade anything for speed. This stuff is going to wipe out every creative job there is, and I expect your side to cheer.",
          ledger: [
            ["jab", "removed", "Congratulations on your little robot helper.", "", "Sarcasm with no claim in it."],
            ["experience", "kept", "I drew children's books for fifteen years, and last month a client told me they'd \"go another direction,\" which means a machine trained on work like mine, without asking and without paying.", "I drew children's books for fifteen years, and last month a client told me they'd \"go another direction,\" which means a machine trained on work like mine, without asking and without paying."],
            ["claim", "restated", "You tech people steal everyone's work and call it progress.", "I call that stealing, and I hear your side call it progress.", "\"You steal\" became \"I call that stealing\". The word stayed."],
            ["claim", "restated", "You'd sell your own grandmother for a faster spreadsheet.", "I think tech people will trade anything for speed.", "The insult became the claim inside it."],
            ["claim", "kept", "This stuff is going to wipe out every creative job there is", "This stuff is going to wipe out every creative job there is"],
            ["claim", "restated", "you'll be cheering", "I expect your side to cheer", "A fact about Person B's future became what you expect."],
          ],
          rests: { values: ["Consent", "Fair pay", "Respect for craft"], evidence: ["A lost client", "How these systems are trained"] },
          underneath: "How much of this is about income, and how much about fifteen years of skill seeming to count for nothing?",
          you: {
            value: "Consent and fair pay for skilled work. You're asking to be asked.",
            look: "\"Every creative job\" is a forecast. Past waves of automation ended some occupations, changed others, and created new ones, and the people who lost were often not the people who gained. Which kinds of illustration work are going first where you are?",
          },
          them: {
            concern: "Person B hasn't spoken yet. People who disagree here often run small operations, and AI does work they could never afford to hire out.",
            strongest: "Cheaper tools have often widened who gets to make things. Photography and desktop publishing did, and both also hurt established trades.",
          },
          fix: { said: "I can't speak for every job. I can speak for mine.", from: "This stuff is going to wipe out every creative job there is", to: "This is wiping out the kind of work I do" },
        },
        {
          from: "B",
          raw: "Oh please, the candle makers cried about light bulbs too. I run a bakery with three employees, and we were drowning in paperwork until AI took it over. That's the only reason I didn't lay somebody off. Nobody owes you a living because you learned to draw. You gatekeepers had a nice little club, and now regular people can make things too, and you can't stand it. Adapt or get left behind.",
          civil: "Candle makers objected to light bulbs too. I run a bakery with three employees, and we were drowning in paperwork until AI took it over. That's the only reason I didn't lay somebody off. I don't believe learning to draw entitles anyone to a living. Regular people can now make things that a small club used to make, and I think people in your field resent that. People who don't adapt will get left behind.",
          ledger: [
            ["claim", "restated", "Oh please, the candle makers cried about light bulbs too.", "Candle makers objected to light bulbs too.", "The eye-roll went. The comparison stayed."],
            ["experience", "kept", "I run a bakery with three employees, and we were drowning in paperwork until AI took it over.", "I run a bakery with three employees, and we were drowning in paperwork until AI took it over."],
            ["experience", "kept", "That's the only reason I didn't lay somebody off.", "That's the only reason I didn't lay somebody off."],
            ["claim", "restated", "Nobody owes you a living because you learned to draw.", "I don't believe learning to draw entitles anyone to a living.", "Aimed at the idea and no longer at Person A's skill."],
            ["claim", "restated", "You gatekeepers had a nice little club, and now regular people can make things too, and you can't stand it.", "Regular people can now make things that a small club used to make, and I think people in your field resent that.", "\"Gatekeepers\" was a label. The charge of resentment stayed, as your belief."],
            ["claim", "restated", "Adapt or get left behind.", "People who don't adapt will get left behind.", "An order became a prediction."],
          ],
          rests: { values: ["Keeping people employed", "Opportunity for ordinary people"], evidence: ["One bakery's payroll", "Earlier inventions"] },
          underneath: "If AI were restricted, are you worried you would be back to choosing who to lay off?",
          you: {
            value: "Keeping people employed and opening doors. You kept a small payroll whole.",
            look: "\"Adapt\" costs different people different amounts. Someone with fifteen years in one craft and bills this month has less room than a business adding a tool. What would the first step look like for Person A?",
          },
          them: {
            concern: "Person A describes being copied without being asked, and then losing a client to the copy.",
            strongest: "The light bulb was not built out of the candle makers' own candles. These systems learned from artists' work, and that makes consent a different question here than in most past inventions.",
          },
          fix: { said: "\"Adapt\" is easy for me to say. I don't know how someone would.", from: "People who don't adapt will get left behind.", to: "I don't know how someone in your trade adapts, and I'd like to hear." },
        },
        {
          from: "A",
          raw: "What club? I made less than your cashier some years. And your light bulb wasn't built out of stolen candles. You saved three jobs, great, gold star. How many did the thing you're paying for kill? You'll never know, because you didn't bother to ask. I'm not against tools, I use them every day. I'm against being robbed and then told to smile.",
          civil: "There was no club. I made less than your cashier some years. And your light bulb wasn't built out of stolen candles. You saved three jobs. The thing you're paying for cost other people theirs, and I don't think you've asked how many. I'm not against tools, I use them every day. I'm against being robbed and then told to smile.",
          ledger: [
            ["claim", "restated", "What club?", "There was no club.", "The retort became a direct answer."],
            ["experience", "kept", "I made less than your cashier some years.", "I made less than your cashier some years."],
            ["claim", "kept", "And your light bulb wasn't built out of stolen candles.", "And your light bulb wasn't built out of stolen candles."],
            ["concession", "kept", "You saved three jobs", "You saved three jobs."],
            ["jab", "removed", "great, gold star", "", "Sarcasm. The credit you gave stayed."],
            ["claim", "restated", "How many did the thing you're paying for kill?", "The thing you're paying for cost other people theirs", "The question already had its answer inside, so it became the claim."],
            ["claim", "restated", "You'll never know, because you didn't bother to ask.", "I don't think you've asked how many", "\"Didn't bother\" was a verdict on Person B. The point stayed."],
            ["claim", "kept", "I'm not against tools, I use them every day.", "I'm not against tools, I use them every day."],
            ["claim", "kept", "I'm against being robbed and then told to smile.", "I'm against being robbed and then told to smile."],
          ],
          rests: { values: ["Consent", "Respect for work"], evidence: ["An illustrator's earnings", "How the tools were trained"] },
          underneath: "If someone had asked first, would you have said yes?",
          you: {
            value: "Credit where the work came from. You use tools, and you want the source paid.",
            look: "The line from one bakery's paperwork to one illustrator's lost client is hard to trace. What would you accept as good evidence of harm: lost commissions, falling rates, fewer openings?",
          },
          them: {
            concern: "Person B was close to laying someone off, and this kept three people paid.",
            strongest: "Those three jobs are as real as yours. A rule that slows the tools has a cost, and that cost falls on people too.",
          },
          fix: { said: "I don't know the number either.", from: "The thing you're paying for cost other people theirs, and I don't think you've asked how many.", to: "The thing you're paying for cost other people theirs, and neither of us knows how many." },
        },
        {
          from: "B",
          raw: "Okay, the candle line got me. But what do you want me to do, un-invent it? If I drop it and the bakery across the street doesn't, I'm closed by summer and those three are out of work, and then you can draw a sad picture about it. I never asked where it learned any of this, no one like me does. If there was a version that paid artists I'd pay extra. Not double, I'm not a charity. But people in your world would rather scream \"theft\" than build that.",
          civil: "Okay, the candle line got me. But I can't un-invent it. If I drop it and the bakery across the street doesn't, I'm closed by summer and those three are out of work. I never asked where it learned any of this, no one like me does. If there was a version that paid artists I'd pay extra. Not double, I'm not a charity. I believe people in your world would rather call it \"theft\" than build that.",
          ledger: [
            ["concession", "kept", "Okay, the candle line got me.", "Okay, the candle line got me."],
            ["claim", "restated", "But what do you want me to do, un-invent it?", "But I can't un-invent it.", "The retort became your claim."],
            ["claim", "kept", "If I drop it and the bakery across the street doesn't, I'm closed by summer and those three are out of work", "If I drop it and the bakery across the street doesn't, I'm closed by summer and those three are out of work."],
            ["jab", "removed", "and then you can draw a sad picture about it", "", "Mockery of Person A's craft."],
            ["concession", "kept", "I never asked where it learned any of this, no one like me does.", "I never asked where it learned any of this, no one like me does."],
            ["claim", "kept", "If there was a version that paid artists I'd pay extra. Not double, I'm not a charity.", "If there was a version that paid artists I'd pay extra. Not double, I'm not a charity."],
            ["claim", "restated", "But people in your world would rather scream \"theft\" than build that.", "I believe people in your world would rather call it \"theft\" than build that.", "\"Scream\" became \"call it\". The charge stayed, as your belief."],
          ],
          rests: { values: ["Looking after staff", "Fair dealing"], evidence: ["A competitor across the street", "Willingness to pay extra"] },
          underneath: "Did you feel accused of a choice you never knew you were making?",
          you: {
            value: "Responsibility to the people on your payroll. You also said what you would pay for.",
            look: "\"Closed by summer\" is a prediction. Which of the tool's tasks could you do another way, and which could you not? The answer tells you how much room you have to choose a supplier.",
          },
          them: {
            concern: "Person A uses tools daily, and wants consent and payment for the work these ones learned from.",
            strongest: "Buyers who ask where a tool learned its skill can change what gets built. As you said, few are asking now.",
          },
          fix: { said: "I don't know that. I'd like to find out.", from: "I believe people in your world would rather call it \"theft\" than build that.", to: "Is anyone in your world building that?" },
        },
      ],
      end: {
        A: { self: "I'm for tools. I want consent and pay for the people whose work trained them.", other: "Person B kept three people employed and would pay extra for a fair version." },
        B: { self: "Three people depend on me first, and I had never asked where the tool learned.", other: "Person A wanted to be asked." },
        open: "Who should pay artists, how much, and what to do about tools already trained.",
      },
    },
  ];

  globalThis.MPScenarios = { topics };
})();
