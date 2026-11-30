import React, { useState } from "react";
import {
  Button,
  Table,
  Tag,
  Modal,
  Form,
  Input,
  Select,
  Popconfirm,
  Avatar,
  Space,
  InputNumber,
  message,
} from "antd";
import { PlusCircleOutlined } from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import { TUser } from "@/app/common/user.type";
import { IOrganization } from "@/app/common/organization.type";
import OrganizationMembersServices from "@/app/services/organization-members.service";
import OrganizationService from "@/app/services/organization.service";
import CreditBalanceServices from "@/app/services/credit-balance.service";
import { axiosUser } from "@/app/lib/axios/axios";
import BulkAddUsersModal from "./BulkAddUsersModal";
import { AnimatedRows, animatedTableComponents } from "@/app/components/motion/AnimatedTable";

interface OrganizationMemberTabProps {
  organizationId: string;
  organization: IOrganization | undefined;
  members: any[];
  availableUsers: TUser[];
  loading: boolean;
  onRefresh: () => void;
}

const OrganizationMemberTab: React.FC<OrganizationMemberTabProps> = ({
  organizationId,
  organization,
  members,
  availableUsers,
  loading,
  onRefresh,
}) => {
  const [messageApi, contextHolder] = message.useMessage();
  const [isEditMemberModalOpen, setIsEditMemberModalOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [isExtraCoinModalOpen, setIsExtraCoinModalOpen] = useState(false);
  const [isBulkAddModalOpen, setIsBulkAddModalOpen] = useState(false);
  const [currentMemberId, setCurrentMemberId] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);

  const [editMemberForm] = Form.useForm();
  const [inviteForm] = Form.useForm();
  const [extraCoinForm] = Form.useForm();

  const organizationMemberService = OrganizationMembersServices(axiosUser);
  const organizationService = OrganizationService(axiosUser);
  const creditBalanceService = CreditBalanceServices(axiosUser);

  const showMessage = (
    type: "error" | "success" | "warning" | "loading",
    content: string,
  ) => {
    messageApi.open({
      type: type,
      content: content,
    });
  };

  const handleEditMember = (member: any) => {
    setCurrentMemberId(member.id);
    editMemberForm.setFieldsValue({
      role: member.role,
      apiKeys: member.apiKeys,
    });
    setIsEditMemberModalOpen(true);
  };

  const onEditMemberFinish = async (values: any) => {
    if (!currentMemberId) return;
    try {
      await organizationMemberService.update(currentMemberId, values);
      setIsEditMemberModalOpen(false);
      showMessage("success", "Member saved");
      onRefresh();
    } catch (error: any) {
      showMessage("error", error?.response?.data?.message || "Could not save the member");
    }
  };

  const handleInvite = () => {
    if (!organization) {
      showMessage("error", "Fail to load data");
      return;
    }
    // นับแบบเดียวกับ backend: สมาชิก active + คำเชิญค้าง; null = ไม่จำกัด, 0 = เต็ม
    const max = organization.maxUserAccess;
    const used = (organization.seatUsed ?? 0) + (organization.seatPending ?? 0);
    if (max !== null && max !== undefined && used >= max) {
      showMessage("error", `Seats full: ${used} of ${max} used (members + pending invites). Raise the limit on the สิทธิ์การใช้งาน tab.`);
      return;
    }
    inviteForm.resetFields();
    setIsInviteModalOpen(true);
  };

  const onInviteFinish = async (values: any) => {
    try {
      await organizationService.invite({
        ...values,
        organizationId: organizationId,
      });
      setIsInviteModalOpen(false);
      showMessage("success", "Invitation sent successfully");
      onRefresh();
    } catch (error: any) {
      let msg = error?.response?.data?.message || "Failed to invite user";
      if (Array.isArray(msg)) msg = msg.join(", ");
      showMessage("error", msg);
    }
  };

  const handleRemoveMember = async (memberId: number) => {
    try {
      await organizationMemberService.delete(memberId);
      showMessage("success", "Member removed");
      onRefresh();
    } catch (error: any) {
      showMessage("error", error?.response?.data?.message || "Could not remove the member");
    }
  };

  const runBulk = async (action: () => Promise<string>) => {
    setBulkBusy(true);
    try {
      showMessage("success", await action());
      setSelectedIds([]);
      onRefresh();
    } catch (error: any) {
      let msg = error?.response?.data?.message || "Action failed";
      if (Array.isArray(msg)) msg = msg.join(", ");
      showMessage("error", msg);
    } finally {
      setBulkBusy(false);
    }
  };

  const handleBulkRemove = () =>
    runBulk(async () => {
      const r = await organizationService.removeMembers(
        organizationId,
        selectedIds,
      );
      return `Removed ${r.removed}, skipped ${r.skipped}`;
    });

  const handleBulkStatus = (status: "active" | "inactive") =>
    runBulk(async () => {
      const r = await organizationService.setMembersStatus(
        organizationId,
        selectedIds,
        status,
      );
      return `${status === "active" ? "Enabled" : "Disabled"} ${r.updated}, skipped ${r.skipped}`;
    });

  const handleBulkSendEmail = () =>
    runBulk(async () => {
      const r = await organizationService.sendAccessEmails(
        organizationId,
        selectedIds,
      );
      const failed = r.failed.length
        ? `, failed ${r.failed.length} (${r.failed.map((f) => `${f.email}: ${f.reason}`).join(", ")})`
        : "";
      return `Sent ${r.sent}${failed}`;
    });

  const handleExtraCoin = () => {
    extraCoinForm.resetFields();
    setIsExtraCoinModalOpen(true);
  };

  const onExtraCoinFinish = async (values: any) => {
    try {
      await creditBalanceService.updateExtraCoin(organizationId, values);
      setIsExtraCoinModalOpen(false);
      showMessage("success", "Extra coin added successfully");
      onRefresh();
    } catch (error: any) {
      console.error(error);
      // backend explains limits, e.g. "Can remove at most 99964 on-top credit"
      const message = error?.response?.data?.message;
      showMessage(
        "error",
        (Array.isArray(message) ? message[0] : message) ||
          "Failed to add extra coin",
      );
    }
  };

  const columns: ColumnsType<any> = [
    {
      title: "User",
      dataIndex: "userId",
      key: "userId",
      render: (userId) => {
        const user = availableUsers.find((u) => u.userId === userId);
        return (
          <Space>
            <Avatar>{user?.fullname?.[0] || "U"}</Avatar>
            {user?.fullname || userId}
          </Space>
        );
      },
    },
    {
      title: "Name",
      dataIndex: ["users", "fullname"],
      key: "fullName",
    },
    {
      title: "Email",
      dataIndex: ["users", "email"],
      key: "email",
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status) => (
        <Tag
          color={status === "active" ? "green" : "red"}
          className="rounded-full px-3"
        >
          {status === "active" ? "Enabled" : "Disabled"}
        </Tag>
      ),
    },
    {
      title: "Role",
      dataIndex: "role",
      key: "role",
      render: (role) => (
        <Tag color={role === "OWNER" ? "gold" : "blue"}>{role}</Tag>
      ),
    },
    {
      title: "Joined At",
      dataIndex: "joinedAt",
      key: "joinedAt",
      render: (text) => new Date(text).toLocaleDateString(),
    },
    {
      title: "Action",
      key: "action",
      render: (_, record) => (
        <Space>
          <Button type="link" onClick={() => handleEditMember(record)}>
            Edit
          </Button>
          <Popconfirm
            title="Remove Member?"
            onConfirm={() => handleRemoveMember(record.id)}
          >
            <Button type="link" danger>
              Remove
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {contextHolder}
      <div className="flex justify-between items-center flex-wrap gap-3 mb-4">
        <Space wrap>
          {selectedIds.length > 0 && (
            <>
              <span className="text-[var(--legacy-99a1af)]">
                {selectedIds.length} selected
              </span>
              <Button
                loading={bulkBusy}
                onClick={handleBulkSendEmail}
              >
                Send access email
              </Button>
              <Popconfirm
                title={`Disable ${selectedIds.length} member(s) in this organization?`}
                onConfirm={() => handleBulkStatus("inactive")}
              >
                <Button loading={bulkBusy}>Disable</Button>
              </Popconfirm>
              <Button
                loading={bulkBusy}
                onClick={() => handleBulkStatus("active")}
              >
                Enable
              </Button>
              <Popconfirm
                title={`Remove ${selectedIds.length} member(s) from this organization?`}
                onConfirm={handleBulkRemove}
              >
                <Button danger loading={bulkBusy}>
                  Remove
                </Button>
              </Popconfirm>
            </>
          )}
        </Space>
        <Space>
          <Button
            type="primary"
            icon={<PlusCircleOutlined className="text-orange-500" />}
            onClick={handleExtraCoin}
          >
            Add Extra
          </Button>
          <Button type="primary" onClick={handleInvite}>
            Invite User
          </Button>
          <Button type="primary" onClick={() => setIsBulkAddModalOpen(true)}>
            Add Users
          </Button>
        </Space>
      </div>

      <AnimatedRows rows={members} rowKey={(row) => row.id} pageSize={10}>
      <Table
        components={animatedTableComponents}
        dataSource={members}
        columns={columns}
        rowKey="id"
        loading={loading}
        pagination={{ pageSize: 10 }}
        rowSelection={{
          selectedRowKeys: selectedIds,
          onChange: (keys) => setSelectedIds(keys as number[]), // rowKey is the numeric member id
          preserveSelectedRowKeys: true,
          getCheckboxProps: (record) => ({ disabled: record.role === "OWNER" }),
        }}
      />
      </AnimatedRows>

      {/* Edit Member Modal */}
      <Modal
        title="Edit Member"
        open={isEditMemberModalOpen}
        onCancel={() => setIsEditMemberModalOpen(false)}
        onOk={() => editMemberForm.submit()}
      >
        <Form
          form={editMemberForm}
          onFinish={onEditMemberFinish}
          layout="vertical"
        >
          <Form.Item name="role" label="Role" rules={[{ required: true }]}>
            <Select>
              <Select.Option value="OWNER">OWNER</Select.Option>
              <Select.Option value="ADMIN">ADMIN</Select.Option>
              <Select.Option value="MEMBER">MEMBER</Select.Option>
              <Select.Option value="VIEWER">VIEWER</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="apiKeys" label="API Keys">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>

      {/* Invite User Modal */}
      <Modal
        title={<div className="text-lg font-bold">Invite User</div>}
        open={isInviteModalOpen}
        onCancel={() => setIsInviteModalOpen(false)}
        footer={null}
        width={600}
      >
        <div className="pt-4">
          <Form form={inviteForm} onFinish={onInviteFinish} layout="vertical">
            <div className="grid grid-cols-2 gap-4">
              <Form.Item
                name="email"
                label="Email"
                rules={[
                  { required: true, message: "Please input email!" },
                  { type: "email", message: "Please enter a valid email!" },
                ]}
              >
                <Input placeholder="name@company.com" />
              </Form.Item>
              <Form.Item
                name="role"
                label="Role"
                rules={[{ required: true, message: "Please select a role!" }]}
                initialValue="MEMBER"
              >
                <Select>
                  <Select.Option value="OWNER">OWNER</Select.Option>
                  <Select.Option value="ADMIN">ADMIN</Select.Option>
                  <Select.Option value="MEMBER">MEMBER</Select.Option>
                  <Select.Option value="VIEWER">VIEWER</Select.Option>
                </Select>
              </Form.Item>
            </div>
            <div className="flex justify-end space-x-2 pt-4 border-t">
              <Button onClick={() => setIsInviteModalOpen(false)}>
                Cancel
              </Button>
              <Button type="primary" htmlType="submit">
                Confirm
              </Button>
            </div>
          </Form>
        </div>
      </Modal>

      <BulkAddUsersModal
        open={isBulkAddModalOpen}
        organizationId={organizationId}
        onClose={() => setIsBulkAddModalOpen(false)}
        onImported={onRefresh}
      />

      {/* Extra Coin Modal */}
      <Modal
        title="Add Extra"
        open={isExtraCoinModalOpen}
        onCancel={() => setIsExtraCoinModalOpen(false)}
        onOk={() => extraCoinForm.submit()}
      >
        <Form
          form={extraCoinForm}
          onFinish={onExtraCoinFinish}
          layout="vertical"
          className="pt-4"
        >
          <Form.Item name="onTopBalance" label="On Top Balance">
            <InputNumber
              style={{ width: "100%" }}
              placeholder="Enter balance"
            />
          </Form.Item>
          <Form.Item name="onTopImage" label="On Top Image">
            <InputNumber style={{ width: "100%" }} placeholder="Enter images" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default OrganizationMemberTab;
