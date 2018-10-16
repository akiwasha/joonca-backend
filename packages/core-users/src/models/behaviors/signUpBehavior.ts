export default function signUpBehavior(model, options) {
  model.addStatics({
    signUp: async (userInput: object, groupName: string) => {
      const User = model;
      const Group = model.otherModel('Group');
      // const {User, Group} = model.allModels();
      const {_id: groupId} = await Group.findOne({name: groupName}, {projection: {_id: 1}});
      const response = await User.insertOne({...userInput, groups: [groupId]});
      const {insertedCount, insertedId} = response;
      const document = await User.findOne(insertedId, {projection: {_id: 1, username: 1}});
      return document;
    }
  });
}
