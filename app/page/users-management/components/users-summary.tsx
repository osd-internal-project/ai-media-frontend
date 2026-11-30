import { Card } from "antd";
import React, { type FC, type ReactElement } from "react";
import { FieldTimeOutlined, UserDeleteOutlined, UsergroupAddOutlined } from "@ant-design/icons";
import CountUpText from "@/app/components/motion/CountUpText";

export interface props {
  getSummary: { total: number; active: number; unabled: number; userGroup: number };
}

export const UsersSummaryPage: FC<props> = ({ getSummary }): ReactElement => {
  return (
    <div className="grid grid-cols-4 gap-10">
      <Card>
        <div className="grid grid-cols-2 justify-between">
          <div className="col col-span-1 text-[24px] text-[#9B9C9E]">{`Total Users`}</div>
          <div className="col col-span-1 flex justify-end text-[#9B9C9E]">
            <UsergroupAddOutlined className="text-[24px] " />
          </div>
        </div>
        <div className="text-[28px]"><CountUpText value={Number(getSummary.total) || 0} /></div>
      </Card>
      <Card>
        <div className="grid grid-cols-2 justify-between">
          <div className="col col-span-1 text-[24px] text-[#9B9C9E]">{`Active Users`}</div>
          <div className="col col-span-1 flex justify-end text-[#9B9C9E]">
            <FieldTimeOutlined className="text-[24px] text-[#9B9C9E]" />
          </div>
        </div>
        <div className="text-[28px] text-[#4AC97E]"><CountUpText value={Number(getSummary.active) || 0} /></div>
      </Card>
      <Card>
        <div className="grid grid-cols-2 justify-between">
          <div className="col col-span-1 text-[24px] text-[#9B9C9E]">{`Unabled`}</div>
          <div className="col col-span-1 flex justify-end text-[#9B9C9E] ">
            <UserDeleteOutlined className="text-[24px] " />
          </div>
        </div>
        <div className="text-[28px] text-[#D0302F]"><CountUpText value={Number(getSummary.unabled) || 0} /></div>
      </Card>
      <Card>
        <div className="grid grid-cols-2 justify-between">
          <div className="col col-span-1 text-[24px] text-[#9B9C9E]">{`User group`}</div>
          <div className="col col-span-1 flex justify-end text-[#9B9C9E]">
            <UsergroupAddOutlined className="text-[24px] " />
          </div>
        </div>
        <div className="text-[28px]"><CountUpText value={Number(getSummary.userGroup) || 0} /></div>
      </Card>
    </div>
  );
};
