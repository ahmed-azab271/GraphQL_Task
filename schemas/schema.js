import {GraphQLSchema , GraphQLObjectType, GraphQLString, GraphQLFloat , GraphQLList , GraphQLID , GraphQLError, GraphQLNonNull} from "graphql"
import { User, Company } from "../database/models.js";

const companyType = new GraphQLObjectType({
    name:"company",
    fields: () => ({
        id:{type: GraphQLID},
        name:{type: GraphQLString},
        address:{type: GraphQLString},
        users: {
            type: new GraphQLList(userType),
            resolve: async (parent, args, context) => {
                const userLoader = context.userLoader;
                if(!parent.users || parent.users.length === 0){
                    return [];
                }
                return await userLoader.loadMany(parent.users);
            }
        }
    })
})

const userType = new GraphQLObjectType({
    name:"user",
    fields: () => ({
        id:{type: GraphQLID},
        name:{type: GraphQLString},
        email:{type: GraphQLString},
        age:{type: GraphQLFloat},
        companies:{
            type: new GraphQLList(companyType),
            resolve:async(parent,args,context)=>{
                const companyLoader = context.companyLoader;
                if(!parent.companies || parent.companies.length === 0){
                    return [];
                }
                return await companyLoader.loadMany(parent.companies);
            }
        },
    })
})

const schema = new GraphQLSchema({
    query: new GraphQLObjectType({
        name : "query",
        fields:{
            users:{
                type: new GraphQLList(userType),
                resolve:async(parent,args)=>{
                    return  await User.find();
                }
            },
            user: {
                type: userType,
                args: { id: { type: new GraphQLNonNull(GraphQLID) } },
                resolve: async (parent, args) => {
                    return await User.findById(args.id);
                }
            },
            companies:{
                type: new GraphQLList(companyType),
                resolve:async()=>{
                    return await Company.find();
                }
            },
            company: {
                type: companyType,
                args: { id: { type: new GraphQLNonNull(GraphQLID) } },
                resolve: async (parent, args) => {
                    return await Company.findById(args.id);
                }
            }
        }
    }),
    mutation : new GraphQLObjectType({
        name : "mutation",
        fields:{
            createUser:{
                type: userType,
                args:{
                    name:{type: new GraphQLNonNull(GraphQLString)}, 
                    email:{type: GraphQLString}, 
                    age:{type: GraphQLFloat}, 
                    companies:{type: new GraphQLList(GraphQLID)}
                },
                resolve:async(parent,args)=>{
                    const user = await User.create(args);
                    if (args.companies && args.companies.length > 0) {
                        await Company.updateMany(
                            { _id: { $in: args.companies } },
                            { $push: { users: user._id } }
                        );
                    }
                    return user;
                }
            },
            updateUser: {
                type: userType,
                args: {
                    id: { type: new GraphQLNonNull(GraphQLID) },
                    name: { type: GraphQLString },
                    email: { type: GraphQLString },
                    age: { type: GraphQLFloat },
                    companies: { type: new GraphQLList(GraphQLID) }
                },
                resolve: async (parent, args) => {
                    const updateData = { ...args };
                    delete updateData.id;
                    const user = await User.findByIdAndUpdate(args.id, updateData, { new: true });
                    if (args.companies) {
                        await Company.updateMany(
                            { _id: { $in: args.companies } },
                            { $addToSet: { users: user._id } }
                        );
                    }
                    return user;
                }
            },
            deleteUser: {
                type: userType,
                args: { id: { type: new GraphQLNonNull(GraphQLID) } },
                resolve: async (parent, args) => {
                    const user = await User.findByIdAndDelete(args.id);
                    if (user) {
                        await Company.updateMany(
                            { users: user._id },
                            { $pull: { users: user._id } }
                        );
                    }
                    return user;
                }
            },
            createCompany:{
                type: companyType,
                args:{
                    name:{type: new GraphQLNonNull(GraphQLString)}, 
                    address:{type: GraphQLString},
                    users:{type: new GraphQLList(GraphQLID)}
                },
                resolve:async(parent,args)=>{
                    const company = await Company.create(args);
                    if (args.users && args.users.length > 0) {
                        await User.updateMany(
                            { _id: { $in: args.users } },
                            { $push: { companies: company._id } }
                        );
                    }
                    return company;
                }
            },
            updateCompany: {
                type: companyType,
                args: {
                    id: { type: new GraphQLNonNull(GraphQLID) },
                    name: { type: GraphQLString },
                    address: { type: GraphQLString },
                    users: { type: new GraphQLList(GraphQLID) }
                },
                resolve: async (parent, args) => {
                    const updateData = { ...args };
                    delete updateData.id;
                    const company = await Company.findByIdAndUpdate(args.id, updateData, { new: true });
                    if (args.users) {
                        await User.updateMany(
                            { _id: { $in: args.users } },
                            { $addToSet: { companies: company._id } }
                        );
                    }
                    return company;
                }
            },
            deleteCompany: {
                type: companyType,
                args: { id: { type: new GraphQLNonNull(GraphQLID) } },
                resolve: async (parent, args) => {
                    const company = await Company.findByIdAndDelete(args.id);
                    if (company) {
                        await User.updateMany(
                            { companies: company._id },
                            { $pull: { companies: company._id } }
                        );
                    }
                    return company;
                }
            }
        }
    })
})

export default schema;