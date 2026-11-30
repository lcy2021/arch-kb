// 格式范例(仅供参考,文件名以 _ 开头不会被站点加载)。
import type { Slot } from '../types';

export const slots: Slot[] = [
	{
		slug: 'middleware/message-queue',
		options: [
			{
				id: 'rabbitmq',
				name: 'RabbitMQ',
				kind: '开源自建',
				summary: '经典的"邮局"式消息队列:生产者把消息投进去,它按规则分发给消费者,处理完才确认删除。',
				pros: ['路由规则灵活(可按主题、按条件分发)', '支持确认、重试、死信队列,业务消息不容易丢', '文档和社区成熟,各语言都有客户端'],
				cons: ['需要自己部署和维护一个服务,内存占用不小', '吞吐量不如 Kafka,不适合海量日志流', '集群运维需要经验'],
				bestFor: '订单、通知、邮件等业务消息,中小规模、要求可靠。',
				avoidWhen: '只有一台 2G 的小服务器且业务很简单,或需要处理每秒几十万条的日志流。',
				ops: 'mid',
				cost: '免费开源',
				cs: 'RabbitMQ.Client,或封装库 MassTransit',
				py: 'pika,或 Celery(以 RabbitMQ 为 broker)',
				recommendedFor: ['api', 'shop'],
			},
			{
				id: 'redis-streams',
				name: 'Redis Streams',
				kind: '开源自建',
				summary: '直接用已有的 Redis 当简易队列,不用再装新服务。',
				pros: ['已经有 Redis 就零新增部署', '性能好,使用简单', '支持消费者组'],
				cons: ['数据在内存中,持久化和可靠性弱于专业队列', '路由和重试等功能要自己补', '容量受内存限制'],
				bestFor: '小项目、已经在用 Redis、消息丢一两条可以接受的场景。',
				avoidWhen: '消息丢失会造成金钱损失(如支付通知)。',
				ops: 'low',
				cost: '免费开源',
				cs: 'StackExchange.Redis',
				py: 'redis-py',
				recommendedFor: ['webapp'],
			},
		],
	},
];
