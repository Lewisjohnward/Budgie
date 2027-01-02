import { TitleBar } from "../components/TitleBar";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  createHorizontalChart,
} from "recharts";
import {
  generateMockData,
  MockDataType,
  RechartsDevtools,
} from "@recharts/devtools";
import { useSpendingData } from "../hooks/useSpendingData";
import { useBudgetSnapshot } from "../../allocation/hooks/useAllocation/useCategories";
import { current } from "immer";
import { Separator } from "../../account/components/Separator";

const PAGE_KEY = "spending-trends" as const;

const data: ReadonlyArray<MockDataType> = [
  { label: "Jan", x: 120, y: 80, z: 45 },
  { label: "Feb", x: 150, y: 95, z: 60 },
  { label: "Mar", x: 90, y: 110, z: 70 },
  { label: "Apr", x: 180, y: 70, z: 55 },
  { label: "May", x: 130, y: 140, z: 85 },
  { label: "Jun", x: 160, y: 100, z: 65 },
];
console.log("data:", data);

// type MockDataType = {
//     label: string;
//     x: number;
//     y: number;
//     z: number;
// }

const Typed = createHorizontalChart<MockDataType, string, number>()({
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
});

export function SpendingTrends() {
  const { titleBarState } = useSpendingData(PAGE_KEY);

  const {
    data: {
      months,
      categories: {
        user: userCategories,
        rta,
        uncategorised: uncategorisedCategory,
      },
      categoryGroups: { user: userCategoryGroups },
      transactions,
    },
  } = useBudgetSnapshot();

  const monthsArray = Object.values(months);
  console.log("monthsArray:", monthsArray);

  const temp = monthsArray.reduce(
    (prev, curr) => {
      const month = curr.month;
      const categoryId = curr.categoryId;

      // Skip system categories
      if (!userCategories[categoryId]) {
        return prev;
      }

      const categoryName = userCategories[categoryId].name;
      const categoryGroupName =
        userCategoryGroups[userCategories[categoryId].categoryGroupId].name;

      if (prev[month] === undefined) {
        prev[month] = { label: month };
      }

      // Skip the RTA category
      if (categoryId === rta.id) return prev;
      if (categoryId === uncategorisedCategory.id) return prev;
      if (curr.activity === 0) return prev;

      const value = prev[month][categoryGroupName] ?? 0;

      prev[month][categoryGroupName] = value + Math.abs(curr.activity);

      return prev;
    },
    {} as Record<string, any>
  );

  const data = Object.values(temp).sort((a, b) =>
    a.label.localeCompare(b.label)
  );
  // const keys = Object.values(userCategories).map((c) => c.name);
  const keys = Object.values(userCategoryGroups).map((c) => c.name);
  console.log("keys:", keys);
  console.log("temp:", temp);

  const trendDetails = [
    { month: "2027-01", spending: "50", cmpToAvg: "7.33" },
    { month: "2027-01", spending: "50", cmpToAvg: "7.33" },
    { month: "2027-01", spending: "50", cmpToAvg: "7.33" },
    { month: "2027-01", spending: "50", cmpToAvg: "7.33" },
  ];
  return (
    <div className="h-full pt-0 flex flex-col gap-2">
      <TitleBar titleBarState={titleBarState} />
      <div className="flex-1 flex gap-4">
        <div className="flex-1 flex flex-col gap-4">
          <div className="flex-1 bg-white rounded">
            <Typed.BarChart
              style={{
                width: "100%",
                // maxWidth: "1500px",
                maxHeight: "500px",
                aspectRatio: 1.618,
              }}
              responsive
              data={data}
              margin={{
                top: 20,
                right: 0,
                left: 0,
                bottom: 5,
              }}
            >
              <CartesianGrid />
              <Typed.XAxis dataKey="label" niceTicks="snap125" />
              <Typed.YAxis width="auto" niceTicks="snap125" />
              <Typed.Tooltip />
              {/* <Legend /> */}
              {keys.map((key, index) => (
                <Typed.Bar
                  key={key}
                  dataKey={key}
                  stackId="a" // same stackId for all
                  fill={`#${Math.floor(Math.random() * 0xffffff)
                    .toString(16)
                    .padStart(6, "0")}`}
                  name={key}
                />
              ))}
              <RechartsDevtools />
            </Typed.BarChart>
          </div>
          <div className="flex-1 py-2 space-y-4 bg-white rounded">
            <div className="grid grid-cols-[10fr_2fr_2fr] px-4">
              <div className="flex justify-start">Month</div>
              <div className="flex justify-end">Spending</div>
              <div className="flex justify-end">Compared to Average</div>
            </div>
            <Separator />
            {trendDetails.map((t) => {
              return (
                <div className="grid grid-cols-[10fr_2fr_2fr] px-4">
                  <div className="flex justify-start">{t.month}</div>
                  <div className="flex justify-end">{t.spending}</div>
                  <div className="flex justify-end">{t.cmpToAvg}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
